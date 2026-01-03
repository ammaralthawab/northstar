// WebCrypto AES-GCM encryption utilities for secure data export/import

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12;
const SALT_LENGTH = 16;
const ITERATIONS = 100000;

/**
 * Derives a cryptographic key from a password using PBKDF2
 */
async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
    );

    return crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer,
            iterations: ITERATIONS,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: ALGORITHM, length: KEY_LENGTH },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * Encrypts data with a password using AES-GCM
 * Returns a base64-encoded string containing salt + iv + ciphertext
 */
export async function encryptData(data: object, password: string): Promise<string> {
    const encoder = new TextEncoder();
    const plaintext = encoder.encode(JSON.stringify(data));

    // Generate random salt and IV
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // Derive key from password
    const key = await deriveKey(password, salt);

    // Encrypt the data
    const ciphertext = await crypto.subtle.encrypt(
        { name: ALGORITHM, iv },
        key,
        plaintext
    );

    // Combine salt + iv + ciphertext
    const combined = new Uint8Array(
        SALT_LENGTH + IV_LENGTH + ciphertext.byteLength
    );
    combined.set(salt, 0);
    combined.set(iv, SALT_LENGTH);
    combined.set(new Uint8Array(ciphertext), SALT_LENGTH + IV_LENGTH);

    // Convert to base64
    return btoa(String.fromCharCode(...combined));
}

/**
 * Decrypts data with a password using AES-GCM
 * Expects a base64-encoded string containing salt + iv + ciphertext
 */
export async function decryptData(encryptedBase64: string, password: string): Promise<object> {
    // Decode from base64
    const combined = new Uint8Array(
        atob(encryptedBase64)
            .split('')
            .map((c) => c.charCodeAt(0))
    );

    // Extract salt, iv, and ciphertext
    const salt = combined.slice(0, SALT_LENGTH);
    const iv = combined.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const ciphertext = combined.slice(SALT_LENGTH + IV_LENGTH);

    // Derive key from password
    const key = await deriveKey(password, salt);

    // Decrypt the data
    const plaintext = await crypto.subtle.decrypt(
        { name: ALGORITHM, iv },
        key,
        ciphertext
    );

    const decoder = new TextDecoder();
    return JSON.parse(decoder.decode(plaintext));
}

/**
 * Validates that the password meets minimum security requirements
 */
export function validatePassword(password: string): { valid: boolean; error?: string } {
    if (password.length < 8) {
        return { valid: false, error: 'Password must be at least 8 characters long' };
    }
    return { valid: true };
}

/**
 * Creates a downloadable encrypted backup file
 */
export async function createEncryptedBackup(data: object, password: string): Promise<Blob> {
    const encrypted = await encryptData(data, password);
    const backup = {
        format: 'northstar-backup',
        version: 1,
        createdAt: new Date().toISOString(),
        data: encrypted,
    };
    return new Blob([JSON.stringify(backup)], { type: 'application/json' });
}

/**
 * Parses and decrypts a backup file
 */
export async function parseEncryptedBackup(
    file: File,
    password: string
): Promise<object> {
    const text = await file.text();
    const backup = JSON.parse(text);

    if (backup.format !== 'northstar-backup') {
        throw new Error('Invalid backup file format');
    }

    if (backup.version !== 1) {
        throw new Error('Unsupported backup version');
    }

    return decryptData(backup.data, password);
}

/**
 * Generates a download for a backup file
 */
export function downloadBackup(blob: Blob, filename?: string): void {
    const name = filename || `northstar-backup-${new Date().toISOString().split('T')[0]}.json`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
