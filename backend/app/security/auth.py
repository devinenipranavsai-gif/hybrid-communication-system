import os
import time
import base64
import hmac
import hashlib
from typing import Optional, Dict, Any
from datetime import datetime, timedelta
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from jose import jwt, JWTError

# ---------------------------------------------------------------------------
# DEVELOPMENT DEMONSTRATION KEYS
# NOTE: In production, store keys securely in hardware security modules (HSM)
# or dedicated secret management services (e.g. AWS Secrets Manager, Vault).
# ---------------------------------------------------------------------------
SECRET_KEY = os.getenv("APP_SECRET_KEY", "hybrid-resilient-comm-demo-secret-key-32b")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24

# Demonstration 256-bit symmetric encryption key for Field Node payload protection
DEMO_PAYLOAD_AES_KEY = os.getenv("DEMO_AES_KEY", "0123456789abcdef0123456789abcdef").encode("utf-8")[:32]
DEMO_HMAC_SECRET = os.getenv("DEMO_HMAC_KEY", "node-mesh-integrity-token-2026").encode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies password using PBKDF2 HMAC SHA256 with salt."""
    try:
        parts = hashed_password.split("$")
        if len(parts) != 3:
            # Fallback simple sha256 check
            return hashlib.sha256(plain_password.encode()).hexdigest() == hashed_password
        iterations = int(parts[0])
        salt = bytes.fromhex(parts[1])
        key = bytes.fromhex(parts[2])
        
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=iterations
        )
        kdf.verify(plain_password.encode(), key)
        return True
    except Exception:
        return False

def get_password_hash(password: str) -> str:
    """Generates salted PBKDF2-HMAC-SHA256 hash."""
    salt = os.urandom(16)
    iterations = 100_000
    kdf = PBKDF2HMAC(
        algorithm=hashes.SHA256(),
        length=32,
        salt=salt,
        iterations=iterations
    )
    key = kdf.derive(password.encode())
    return f"{iterations}${salt.hex()}${key.hex()}"

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """Creates a JWT access token with role claims."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    """Decodes and validates a JWT access token."""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

# --- DEMONSTRATION MESSAGE ENCRYPTION & INTEGRITY ---

def encrypt_message_payload(plain_text: str) -> str:
    """
    Demonstration AES-256-GCM AEAD encryption.
    Generates a fresh 96-bit nonce, encrypts plaintext, and encodes as base64.
    Format: base64(nonce + ciphertext + tag)
    """
    try:
        aesgcm = AESGCM(DEMO_PAYLOAD_AES_KEY)
        nonce = os.urandom(12)
        ciphertext = aesgcm.encrypt(nonce, plain_text.encode("utf-8"), None)
        combined = nonce + ciphertext
        return base64.b64encode(combined).decode("utf-8")
    except Exception as e:
        return f"[ENCRYPTION_ERROR: {str(e)}]"

def decrypt_message_payload(encrypted_b64: str) -> str:
    """
    Decrypts AES-256-GCM message payload.
    """
    try:
        combined = base64.b64decode(encrypted_b64.encode("utf-8"))
        nonce = combined[:12]
        ciphertext = combined[12:]
        aesgcm = AESGCM(DEMO_PAYLOAD_AES_KEY)
        decrypted = aesgcm.decrypt(nonce, ciphertext, None)
        return decrypted.decode("utf-8")
    except Exception as e:
        return f"[DECRYPTION_ERROR: {str(e)}]"

def generate_hmac_signature(message_id: str, sender_id: str, payload: str, timestamp_str: str) -> str:
    """
    Computes an HMAC-SHA256 signature over message metadata and payload for tamper detection.
    """
    canonical_str = f"{message_id}|{sender_id}|{payload}|{timestamp_str}"
    sig = hmac.new(DEMO_HMAC_SECRET, canonical_str.encode("utf-8"), hashlib.sha256).hexdigest()
    return sig

def verify_hmac_signature(message_id: str, sender_id: str, payload: str, timestamp_str: str, provided_sig: str) -> bool:
    """Verifies HMAC signature in constant time."""
    expected_sig = generate_hmac_signature(message_id, sender_id, payload, timestamp_str)
    return hmac.compare_digest(expected_sig, provided_sig)
