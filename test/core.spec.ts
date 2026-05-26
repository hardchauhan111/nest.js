import { strict as assert } from 'assert';
import { isValidCard } from '../src/cards/luhn';
import { getRetryDelay, isRetryableError } from '../src/payments/retry.service';

assert.equal(isValidCard('4111111111111111'), true);
assert.equal(isValidCard('4242424242424242'), true);
assert.equal(isValidCard('4111111111111112'), false);
assert.equal(isValidCard('not-a-card'), false);

assert.equal(isRetryableError('NETWORK_TIMEOUT'), true);
assert.equal(isRetryableError('RATE_LIMIT_EXCEEDED'), true);
assert.equal(isRetryableError('HTTP_5XX'), true);
assert.equal(isRetryableError('INSUFFICIENT_FUNDS'), false);
assert.equal(isRetryableError('INVALID_CARD'), false);
assert.equal(isRetryableError('CARD_EXPIRED'), false);

const firstDelay = getRetryDelay(1);
const secondDelay = getRetryDelay(2);

assert(firstDelay >= 500 && firstDelay <= 749);
assert(secondDelay >= 1000 && secondDelay <= 1249);

console.log('core tests passed');
