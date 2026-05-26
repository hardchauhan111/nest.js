import { Injectable } from '@nestjs/common';

type LogLevel = 'info' | 'warn' | 'error';

interface LogFields {
	userId?: string;
	transactionId?: string;
	eventType: string;
	correlationId?: string;
	duration?: number;
	error?: unknown;
	[key: string]: unknown;
}

@Injectable()
export class StructuredLogger {
	log(level: LogLevel, serviceName: string, fields: LogFields) {
		const error =
			fields.error instanceof Error
				? { name: fields.error.name, message: fields.error.message, stack: fields.error.stack }
				: fields.error;

		const entry = {
			timestamp: new Date().toISOString(),
			level,
			serviceName,
			...fields,
			error,
		};

		if (!entry.error) {
			delete entry.error;
		}

		const line = JSON.stringify(entry);
		if (level === 'error') {
			console.error(line);
			return;
		}
		if (level === 'warn') {
			console.warn(line);
			return;
		}
		console.log(line);
	}
}
