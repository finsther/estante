export type Result<Value, ErrorCode extends string> =
  | {readonly ok: true; readonly value: Value}
  | {readonly ok: false; readonly error: {readonly code: ErrorCode}};

export function success<Value>(value: Value): {readonly ok: true; readonly value: Value} {
  return {ok: true, value};
}

export function failure<ErrorCode extends string>(
  code: ErrorCode,
): {readonly ok: false; readonly error: {readonly code: ErrorCode}} {
  return {ok: false, error: {code}};
}
