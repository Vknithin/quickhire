import Jimp from 'jimp';

async function processLogo() {
    const file1 = 'src/assets/logo.png';
    const file2 = 'public/favicon.png';

    for (const file of [file1, file2]) {
        try {
            const image = await Jimp.read(file);

            // Remove white background
            image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (x, y, idx) {
                const red = this.bitmap.data[idx + 0];
                const green = this.bitmap.data[idx + 1];
                const blue = this.bitmap.data[idx + 2];

                // If pixel is very close to white, make it transparent
                if (red > 235 && green > 235 && blue > 235) {
                    this.bitmap.data[idx + 3] = 0; // Set alpha to 0 (transparent)
                }
            });

            // Crop the image to remove all the blank transparent space around the logo
            image.autocrop();

            await image.writeAsync(file);
            console.log('Successfully processed and cropped', file);
        } catch (err) {
            console.error('Error processing', file, err);
        }
    }
}

processLogo();
