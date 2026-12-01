const isLogged = () => {
    return !!localStorage.getItem('token');
};

const isAdmin = () => {
    let isAdmin = false;
    if (localStorage.getItem('token')) {
        const user = JSON.parse(localStorage.getItem('userLogged'));
        isAdmin = user.role == 1;
    }
    return isAdmin;
};

const transformAarrayIntoSelectOptions = (array, field) => {
    return array.map((item) => {
        return {
            value: item.id,
            label: item[field.optionLabel] || item.name
        };
    });
};

const getImageUrl = (imagePath) => {
    if (!imagePath) return '';
    return import.meta.env.VITE_IMAGES_PATH + imagePath;
};

export { isAdmin, isLogged, transformAarrayIntoSelectOptions, getImageUrl };
