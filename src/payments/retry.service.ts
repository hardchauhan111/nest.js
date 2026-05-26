export function getRetryDelay(attempt: number): number {
    const baseDelay = 500;
    const jitter = Math.floor(Math.random() * 250);

    return baseDelay * Math.pow(2, attempt - 1) + jitter;
}

export function isRetryableError(errorCode?: string): boolean {
	return ['NETWORK_TIMEOUT', 'RATE_LIMIT_EXCEEDED', 'HTTP_5XX', 'CONNECTION_ERROR'].includes(
		errorCode || '',
	);
}
