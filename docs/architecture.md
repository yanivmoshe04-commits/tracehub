# TraceHub architecture

## Receiving a log (POST /logs)

An app sends a log as JSON to `POST /logs`. The server then:

1. **Receives** the request.
2. **Validates** the log. If it is invalid (for example, no `timestamp` or an unknown `level`), it stops and returns **400 Bad Request** with a message saying what is wrong.
3. **Saves** the log.
4. **Returns 201 Created**.

## Layers

| Layer      | Its job                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| Route      | Handles HTTP: takes the request in and sends the response with a status code.                               |
| Validation | Checks that the log has the required fields with valid values (`timestamp`, `level`, `service`, `message`). |
| Service    | The logic: takes a valid log and asks the LogStore to save it. Also runs searches.                          |
| LogStore   | Stores logs and finds them again.                                                                           |

Each layer only talks to the one below it.

## LogStore

`LogStore` is an interface: it lists what any log storage must be able to do, without saying how.

```ts
interface LogStore {
  save(log: Log): Promise<void>;
  search(filters: LogFilters): Promise<Log[]>;
}
```

The service depends on this interface, not on a specific database. Only the implementation knows where logs are kept:

- `InMemoryLogStore` keeps logs in an array. Used now and in tests.
- `ClickHouseLogStore` keeps logs in ClickHouse. Comes later.

Switching from one to the other changes one line, where the server is put together. The route, validation and service do not change.

## Testing

Tests use `InMemoryLogStore`:

- They run fast and need no database running.
- Each test starts with an empty store, so tests don't affect each other.
- It is easy to check exactly what was saved.# TraceHub architecture

## Receiving a log (POST /logs)

An app sends a log as JSON to `POST /logs`. The server then:

1. **Receives** the request.
2. **Validates** the log. If it is invalid (for example, no `timestamp` or an unknown `level`), it stops and returns **400 Bad Request** with a message saying what is wrong.
3. **Saves** the log.
4. **Returns 201 Created**.

## Layers

| Layer      | Its job                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| Route      | Handles HTTP: takes the request in and sends the response with a status code.                               |
| Validation | Checks that the log has the required fields with valid values (`timestamp`, `level`, `service`, `message`). |
| Service    | The logic: takes a valid log and asks the LogStore to save it. Also runs searches.                          |
| LogStore   | Stores logs and finds them again.                                                                           |

Each layer only talks to the one below it.

## LogStore

`LogStore` is an interface: it lists what any log storage must be able to do, without saying how.

```ts
interface LogStore {
  save(log: Log): Promise<void>;
  search(filters: LogFilters): Promise<Log[]>;
}
```

The service depends on this interface, not on a specific database. Only the implementation knows where logs are kept:

- `InMemoryLogStore` keeps logs in an array. Used now and in tests.
- `ClickHouseLogStore` keeps logs in ClickHouse. Comes later.

Switching from one to the other changes one line, where the server is put together. The route, validation and service do not change.

## Testing

Tests use `InMemoryLogStore`:

- They run fast and need no database running.
- Each test starts with an empty store, so tests don't affect each other.
- It is easy to check exactly what was saved.# TraceHub architecture

## Receiving a log (POST /logs)

An app sends a log as JSON to `POST /logs`. The server then:

1. **Receives** the request.
2. **Validates** the log. If it is invalid (for example, no `timestamp` or an unknown `level`), it stops and returns **400 Bad Request** with a message saying what is wrong.
3. **Saves** the log.
4. **Returns 201 Created**.

## Layers

| Layer      | Its job                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| Route      | Handles HTTP: takes the request in and sends the response with a status code.                               |
| Validation | Checks that the log has the required fields with valid values (`timestamp`, `level`, `service`, `message`). |
| Service    | The logic: takes a valid log and asks the LogStore to save it. Also runs searches.                          |
| LogStore   | Stores logs and finds them again.                                                                           |

Each layer only talks to the one below it.

## LogStore

`LogStore` is an interface: it lists what any log storage must be able to do, without saying how.

```ts
interface LogStore {
  save(log: Log): Promise<void>;
  search(filters: LogFilters): Promise<Log[]>;
}
```

The service depends on this interface, not on a specific database. Only the implementation knows where logs are kept:

- `InMemoryLogStore` keeps logs in an array. Used now and in tests.
- `ClickHouseLogStore` keeps logs in ClickHouse. Comes later.

Switching from one to the other changes one line, where the server is put together. The route, validation and service do not change.

## Testing

Tests use `InMemoryLogStore`:

- They run fast and need no database running.
- Each test starts with an empty store, so tests don't affect each other.
- It is easy to check exactly what was saved.
