const Jimp = require('jimp');

async function processLogo() {
    const file1 = 'src/assets/logo.png';
    const file2 = 'public/favicon.png';

    for (const file of [file1, file2]) {
        try {
            const image = await Jimp.read(file);
            console.log(`Processing ${file} (width: ${image.bitmap.width}, height: ${image.bitmap.height})`);

            // Remove white background and set to transparent
            image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
                const red = this.bitmap.data[idx + 0];
                const green = this.bitmap.data[idx + 1];
                const blue = this.bitmap.data[idx + 2];

                // If the pixel is very close to white, make it transparent
                // Using a threshold of >230 to catch off-whites resulting from anti-aliasing edge blending
                if (red > 230 && green > 230 && blue > 230) {
                    this.bitmap.data[idx + 3] = 0; // alpha to 0
                }
            });

            // Autocrop will snap the image bounds down to the first non-transparent pixel, effectively maximizing its size inside its padding box
            image.autocrop();

            await image.writeAsync(file);
            console.log(`Successfully processed, stripped white bg, and cropped ${file}`);
        } catch (err) {
            console.error('Error processing', file, err);
        }
    }
}

processLogo();
