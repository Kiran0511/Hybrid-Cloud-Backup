// confidentialModule.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = 5001;

// Middleware to parse raw binary data
app.use(express.raw({ type: 'application/octet-stream', limit: '100mb' }));
// Middleware to parse JSON data
app.use(express.json({ limit: '100mb' }));

// Load RSA public and private keys
const publicKeyPath = path.join(__dirname, 'keys', 'public.pem');
const privateKeyPath = path.join(__dirname, 'keys', 'private.pem');
const publicKey = fs.readFileSync(publicKeyPath, 'utf8');
const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

app.post('/encrypt', (req, res) => {
  try {
    const fileBuffer = req.body;

    if (!fileBuffer || !Buffer.isBuffer(fileBuffer)) {
      return res.status(400).json({ error: 'Invalid file buffer' });
    }

    // Generate a random AES key (32 bytes for AES-256)
    const aesKey = crypto.randomBytes(32);
    
    // Generate a random IV (16 bytes for AES-CBC)
    const iv = crypto.randomBytes(16);

    // Encrypt the file data with AES-256-CBC
    const aesCipher = crypto.createCipheriv('aes-256-cbc', aesKey, iv);
    let encryptedData = aesCipher.update(fileBuffer);
    encryptedData = Buffer.concat([encryptedData, aesCipher.final()]);

    // Encrypt the AES key with RSA public key
    const encryptedAesKey = crypto.publicEncrypt(
      {
        key: publicKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      },
      aesKey
    );

    // Send encrypted AES key, encrypted data, and IV as base64
    res.status(200).json({ 
      encryptedKey: encryptedAesKey.toString('base64'),
      encryptedData: encryptedData.toString('base64'),
      iv: iv.toString('base64')
    });
  } catch (err) {
    console.error('Encryption failed:', err);
    res.status(500).json({ error: 'Encryption failed' });
  }
});

app.post('/decrypt', (req, res) => {
  try {
    const { encryptedKey, encryptedData, iv } = req.body;

    if (!encryptedKey || !encryptedData || !iv) {
      return res.status(400).json({ error: 'Missing required encryption data' });
    }

    // Decrypt the AES key with RSA private key
    const aesKey = crypto.privateDecrypt(
      {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
      },
      Buffer.from(encryptedKey, 'base64')
    );

    // Decrypt the file data with AES
    const aesDecipher = crypto.createDecipheriv('aes-256-cbc', aesKey, Buffer.from(iv, 'base64'));
    let decryptedData = aesDecipher.update(Buffer.from(encryptedData, 'base64'));
    decryptedData = Buffer.concat([decryptedData, aesDecipher.final()]);

    // Send the decrypted data as binary
    res.set('Content-Type', 'application/octet-stream');
    res.send(decryptedData);
  } catch (err) {
    console.error('Decryption failed:', err);
    res.status(500).json({ error: 'Decryption failed' });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'confidential-module',
    timestamp: new Date().toISOString()
  });
});

app.listen(PORT, () => {
  console.log(`Confidential Module running at http://localhost:${PORT}`);
});
