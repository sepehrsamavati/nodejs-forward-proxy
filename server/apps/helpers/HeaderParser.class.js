module.exports = class HeaderParser {
	constructor(header){
		this.header = header;
		this.headerLines = header?.split('\n');
	}

	#getLine ({ index, startsWith, getValue = false }) {
		const lines = this.headerLines;
		if(Array.isArray(lines))
		{
			if(!isNaN(index))
				return lines[index];
			if(startsWith)
			{
				startsWith = startsWith.toUpperCase();
				const line = lines.find(line => line.toUpperCase().startsWith(startsWith));
				return line ? ( getValue ? line.slice(startsWith.length) : line ) : undefined
			}
		}
		return undefined;
	}

	isTLS(){
		return Boolean(this.header?.trimStart().toUpperCase().startsWith("CONNECT"));
	}

	getConnectTo (){
		return this.#getLine({ index: 0 })?.split(' ')[1]
	}

	getHost (){
		return this.#getLine({ startsWith: 'Host: ', getValue: true })?.trim() // Find line (and get its value) that starts with 'Host: '
	}

	basicAuthorization (parse = false){
		const authKey = "Proxy-Authorization: Basic ";
		const base64String = this.#getLine({ startsWith: authKey, getValue: true });
		if(base64String)
		{
			const plainText = Buffer.from(base64String, 'base64').toString('ascii');
			if(plainText)
			{
				if(parse)
				{
					const userPass = plainText.split(':');
					return {
						username: userPass.shift(),
						password: userPass.join(':'),
					};
				}
				return plainText;
			}
			else
				return undefined;
		}
		else
			return undefined;
	}
}