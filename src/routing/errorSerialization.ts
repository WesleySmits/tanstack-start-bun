import { createSerializationAdapter } from '@tanstack/react-router';
import { createIsomorphicFn } from '@tanstack/react-start';

import { safeServerFailure } from './serverErrors';
import { ServerFailure } from './ServerFailure';

const serializeError = createIsomorphicFn()
  .server((error: Error) => ({ reference: safeServerFailure(error).reference }))
  .client((error: Error) => ({ reference: error instanceof ServerFailure ? error.reference : undefined }));

/** Applies to both router hydration and server-function responses, ahead of TanStack's Error plugin. */
export const errorSerialization = createSerializationAdapter({
  key: 'SafeError',
  test: (value): value is Error => value instanceof Error,
  toSerializable: serializeError,
  fromSerializable: ({ reference }) => new ServerFailure(reference),
});
