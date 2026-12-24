export function getErrorMessage(err, fallback = 'Something went wrong') {
  const apiError = err?.response?.data?.error;
  if (apiError?.details?.length) {
    return apiError.details[0].message;
  }
  return apiError?.message || err?.message || fallback;
}
