---
name: Backend NestJS
description: NestJS module, controller, service, DTO, guard, filter, and configuration patterns for a Prisma/PostgreSQL API.
---

# Backend: NestJS

Use this skill when implementing or reviewing NestJS endpoints.

## Module Shape

```text
modules/tasks/
  tasks.module.ts
  tasks.controller.ts
  tasks.service.ts
  dto/
    create-task.dto.ts
    update-task.dto.ts
    list-tasks-query.dto.ts
  domain/
    task.errors.ts
    task.policy.ts
```

- One module per feature/domain.
- Controllers handle transport only.
- Services own business rules, ownership, and transactions.
- DTOs define the public contract.
- Domain errors are mapped centrally.

```ts
@Module({
  controllers: [TasksController],
  providers: [TasksService, TaskPolicy],
  exports: [TasksService],
})
export class TasksModule {}
```

## Controllers

```ts
@Controller("tasks")
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query() query: ListTasksQueryDto) {
    return this.tasks.list(user, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateTaskDto) {
    return this.tasks.create(user, dto);
  }

  @Patch(":id")
  update(
    @CurrentUser() user: AuthUser,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() dto: UpdateTaskDto,
  ) {
    return this.tasks.update(user, id, dto);
  }
}
```

Rules:

- Use `ParseUUIDPipe` or the project's ID validation.
- Never pass the raw request into a service.
- Keep status codes meaningful.
- Do not put Prisma calls in controllers.

## DTOs and Validation

```ts
export class CreateTaskDto {
  @IsString()
  @Length(1, 200)
  title!: string;

  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;
}
```

- Enable a global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, and `transform` when the project can tolerate it.
- Validate query params too.
- Normalize strings before persistence.
- Do not accept `tenantId`, `ownerId`, `role`, or `price` from the client unless the contract explicitly allows it.

## Services

- Business logic and ownership checks live here.
- Use domain errors instead of returning `null` sentinels.
- Scope tenant-owned writes and reads.
- Use `$transaction` for multi-write invariants.
- Keep methods focused; extract policies for complex authorization.

```ts
async update(user: AuthUser, id: string, dto: UpdateTaskDto): Promise<Task> {
  const result = await this.prisma.task.updateMany({
    where: { id, tenantId: user.tenantId },
    data: { ...dto, updatedAt: new Date() },
  });

  if (result.count === 0) throw new TaskNotFoundError(id);
  return this.findOne(user, id);
}
```

## Guards and Authorization

- Authentication guard on protected controllers or globally with explicit public routes.
- Coarse role checks in guards; object ownership in services.
- Do not rely on the UI to hide actions.
- Use a `@CurrentUser()` decorator that returns a typed principal.
- For multi-tenant systems, derive the tenant from the authenticated principal, not from a header or body.

## Errors and Filters

```ts
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    // Map domain errors to stable codes; never leak stack traces or SQL.
  }
}
```

- Stable machine-readable error codes.
- 400 validation, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 422 semantic validation, 429 rate limit, 500 unexpected.
- Log unexpected errors with a request ID; do not log secrets.

## Interceptors and Cross-Cutting Concerns

- Response envelope, request ID, timing, and structured logging belong in interceptors or middleware.
- Do not hide errors by transforming them into 200 responses.
- Keep interceptors small and composable.

## Configuration

If the repo uses `@nestjs/config`, prefer `registerAs`:

```ts
// src/config/app.config.ts
import { registerAs } from "@nestjs/config";

export default registerAs("app", () => ({
  port: parseInt(process.env.PORT ?? "3000", 10) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
}));
```

```ts
// src/app.module.ts
ConfigModule.forRoot({
  isGlobal: true,
  load: [appConfig, jwtConfig],
});
```

- Add a `FRONTEND_URL` config entry for CORS.
- Validate required env vars at startup where practical.
- Access values through `ConfigService`, not scattered `process.env`.
- Commit `.env.example`, never `.env`.
- Match the repo's Prettier style (for example `singleQuote: true` and `trailingComma: "all"`).

## CORS for a Separate Frontend

The frontend runs on a different origin (for example `http://localhost:5173`) from the API. If CORS is not enabled yet, add it when the frontend connects.

```ts
app.enableCors({
  origin: process.env.FRONTEND_URL?.split(",") ?? ["http://localhost:5173"],
  credentials: true,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
});
```

- Never use `origin: "*"` with credentials.
- Keep allowed origins in environment configuration.
- Set a global prefix (for example `/api`) and keep it aligned with the frontend's `VITE_API_URL`.
- Test the preflight request when using cookies or custom auth headers.

## REST Contract for the Frontend

- Keep `docs/api-contract.md` or an OpenAPI document in the backend repo when the frontend cannot generate types.
- Document endpoints, DTOs, status codes, auth, pagination, and the error envelope.
- Treat response shape changes as contract changes and update the frontend in the same change set.
- Do not expose internal Prisma models directly; map them to response DTOs.

## Prisma Integration

A common NestJS layout keeps Prisma in `src/database`:

```text
src/database/
  database.module.ts    @Global() PrismaModule
  database.service.ts   PrismaService extends PrismaClient
```

- `PrismaModule` is global or imported explicitly; `PrismaService` extends `PrismaClient`.
- Connect on `onModuleInit`, disconnect on `onModuleDestroy`.
- Do not instantiate `PrismaClient` per request.
- Use `select`/`include` to avoid leaking fields.
- See the `prisma-postgres` skill for schema and query guidance.

## Testing

If the backend uses **Jest + Supertest**, use that setup rather than adding Vitest:

```text
src/**/*.spec.ts      unit tests
test/*.e2e-spec.ts    E2E tests with Supertest
```

- Unit tests for services with Prisma mocked at the boundary.
- E2E tests with the Nest `TestingModule` and Supertest.
- Test guards, validation, ownership, not-found, conflict, and happy paths.
- Test transaction rollback with an induced failure.
- Use factories/fixtures; reset state between tests.
- Do not add Vitest to a Jest-configured backend unless the project is migrating.

```ts
const moduleRef = await Test.createTestingModule({
  controllers: [TasksController],
  providers: [TasksService, { provide: PrismaService, useValue: prismaMock }],
}).compile();
```

## Verification

```bash
yarn lint
yarn test         # Jest
yarn test:e2e     # Jest + Supertest
yarn build        # nest build
yarn prisma validate
yarn prisma migrate status
```

A NestJS repo may not have a separate `typecheck` script; `nest build` performs the TypeScript build. Report anything that could not run, especially database-dependent suites.
