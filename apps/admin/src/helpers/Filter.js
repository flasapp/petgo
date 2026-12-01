const truncateText = (text, num = 50) => {
    if (typeof text !== 'string' || text.length <= num) return text;
    return (
        text
            .split('')
            .filter((_char, index) => index < num)
            .join('') + '...'
    );
};

export { truncateText };
