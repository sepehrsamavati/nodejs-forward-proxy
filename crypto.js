const crypto = require('node:crypto');
const { encryptionKey, encryptionIV: iv } = require("./cfg");

const encrypt = ((plainText, key = encryptionKey) => {
    const result = {};
    try{
        const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
        let cipherText = cipher.update(Buffer.from(plainText, "utf8"));
        cipherText = Buffer.concat([cipherText, cipher.final()]);
        // const combinedData = Buffer.concat([iv, cipherText]);
        const combinedString = cipherText.toString("base64");
        result.encrypted = combinedString;
    } catch(e){
        result.error = e.message ?? e;
    }
	return result;
});

const decrypt = ((encrypted, key = encryptionKey) => {
    const result = {};
    try{
        let decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(encrypted, 'base64', 'utf8');
        result.decrypted = (decrypted + decipher.final('utf8'));
    } catch(e){
        result.error = e.message ?? e;
    }
	return result;
});

/* decrypt with IV:

        const combinedData = Buffer.from(combinedString, "base64");
        const iv = Buffer.alloc(IV_SIZE);
        const cipherText = Buffer.alloc(combinedData.length - iv.length);
        combinedData.copy(iv, 0, 0, iv.length);
        combinedData.copy(cipherText, 0, iv.length);
        const decipher = crypto.createDecipheriv("aes-256-cbc", keyString, iv);
        let plainText = decipher.update(cipherText, "utf8");
        plainText += decipher.final("utf8");
        return plainText;
*/

module.exports = {
    encrypt,
    decrypt
};