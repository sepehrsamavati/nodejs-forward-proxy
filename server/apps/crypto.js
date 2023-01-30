const {
    scryptSync,
    createCipheriv,
    createDecipheriv,
  } = require('node:crypto');

const config = require("../cfg");

const algorithm = 'aes-192-cbc', encoding = "hex";
const password = config.chain.encryption.password;

const key = scryptSync(password, 'salt', 24);
const iv = Buffer.alloc(16, 0); // Initialization vector.


const b64encode = plain => Buffer.from(plain.toString('base64'));

const b64decode = code => Buffer.from(typeof code === "string" ? code : code.toString(), 'base64');

const encode = plain => new Promise(resolve => {
    const cipher = createCipheriv(algorithm, key, iv);

    let encrypted = '';
    cipher.setEncoding(encoding);

    cipher.on('data', (chunk) => encrypted += chunk);
    cipher.on('end', () => resolve(encrypted));
    cipher.write(plain.toString('base64'));
    cipher.end();
});

const decode = code => new Promise(resolve => {
    const decipher = createDecipheriv(algorithm, key, iv);

    let decrypted = '';

    decipher.on('readable', () => {
        let chunk;
        while (null !== (chunk = decipher.read())) {
            decrypted += chunk.toString('utf8');
        }
    });

    decipher.on('end', () => {
        resolve(b64decode(decrypted));
    });

    decipher.write(code.toString(), encoding);
    decipher.end();
});

module.exports = { encode, decode };