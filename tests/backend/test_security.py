import pytest
from backend.app.security.auth import (
    get_password_hash, verify_password,
    create_access_token, decode_access_token,
    encrypt_message_payload, decrypt_message_payload,
    generate_hmac_signature, verify_hmac_signature
)

def test_password_hashing():
    raw = "operatorPass2026!"
    hashed = get_password_hash(raw)
    assert hashed != raw
    assert verify_password(raw, hashed) is True
    assert verify_password("wrongPass", hashed) is False

def test_jwt_token_generation():
    payload = {"sub": "operator1", "role": "OPERATOR"}
    token = create_access_token(payload)
    assert isinstance(token, str)
    decoded = decode_access_token(token)
    assert decoded["sub"] == "operator1"
    assert decoded["role"] == "OPERATOR"

def test_aes_message_encryption_decryption():
    secret_text = "CONFIDENTIAL: Sector 7 GPS lat=37.7749, lon=-122.4194"
    encrypted_b64 = encrypt_message_payload(secret_text)
    assert encrypted_b64 != secret_text
    decrypted = decrypt_message_payload(encrypted_b64)
    assert decrypted == secret_text

def test_hmac_integrity_verification():
    msg_id = "msg-101"
    sender = "Node-01"
    payload = "Sensor payload data"
    ts = "2026-08-30T10:00:00Z"
    
    sig = generate_hmac_signature(msg_id, sender, payload, ts)
    assert len(sig) == 64 # SHA-256 hex
    assert verify_hmac_signature(msg_id, sender, payload, ts, sig) is True
    # Tampered message
    assert verify_hmac_signature(msg_id, sender, "TAMPERED PAYLOAD", ts, sig) is False
