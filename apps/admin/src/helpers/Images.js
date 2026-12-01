function getBlobFromCanvas(canvas, calidad) {
    return new Promise((resolve) => {
        canvas.toBlob(
            (blob) => {
                resolve(blob);
            },
            'image/jpeg',
            calidad
        );
    });
}

function loadImage(file) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const reader = new FileReader();

        reader.onload = function (e) {
            img.src = e.target.result;
        };

        img.onload = function () {
            resolve(img);
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

const convertExcel = async (file) => {
    const reader = new FileReader();
    // Usamos una promesa implícita sin necesidad de `new Promise`
    let base64String = '';
    // Usamos el evento load para obtener el resultado
    reader.onload = (event) => {
        base64String = event.target.result.split(',')[1]; // Extraemos solo la parte base64
    };
    // Usamos un evento para detectar errores
    reader.onerror = () => {
        throw new Error('Error al leer el archivo');
    };
    reader.readAsDataURL(file);
    // Esperamos a que el archivo se lea completamente antes de continuar
    while (!base64String) {
        await new Promise((resolve) => setTimeout(resolve, 100)); // Esperar hasta que el base64 esté listo
    }

    return new File([base64String], file.name, {
        type: file.type,
        lastModified: Date.now()
    });
};

const convertImage = async (file, maxWidth = 800, maxHeight = 600, calidad = 0.7) => {
    if (!file.type.startsWith('image/')) {
        throw new Error('El archivo no es una imagen');
    }

    const img = await loadImage(file);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    let width = img.width;
    let height = img.height;

    // Mantener proporciones
    if (width > height) {
        if (width > maxWidth) {
            height = Math.round((height *= maxWidth / width));
            width = maxWidth;
        }
    } else {
        if (height > maxHeight) {
            width = Math.round((width *= maxHeight / height));
            height = maxHeight;
        }
    }

    canvas.width = width;
    canvas.height = height;
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await getBlobFromCanvas(canvas, calidad);
    return new File([blob], file.name, {
        type: 'image/jpeg',
        lastModified: Date.now()
    });
};

const downloadPDF = (url, name = 'Invoice') => {
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export { convertExcel, convertImage, downloadPDF };
