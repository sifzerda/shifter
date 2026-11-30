function createSenderValidator(getWindow) {
    return (event) => {
        const window = getWindow();
        if (!window || window.isDestroyed() ||
            event.sender !== window.webContents ||
            event.senderFrame !== window.webContents.mainFrame) {
            throw new Error("Unauthorized IPC request.");
        }
    };
}

module.exports = { createSenderValidator };
