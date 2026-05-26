import * as crypto from 'crypto';

const algorithm = 'aes-256-cbc';
const keyMaterial = process.env.ENCRYPTION_KEY || 'local-development-encryption-key';
const key =
	/^[a-fA-F0-9]{64}$/.test(keyMaterial)
		? Buffer.from(keyMaterial, 'hex')
		: crypto.createHash('sha256').update(keyMaterial).digest();

export function encrypt(text: string) {
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv(algorithm, key, iv);

  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);

  return iv.toString('hex') + ':' + encrypted.toString('hex');
}
