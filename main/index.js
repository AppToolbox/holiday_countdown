"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron = require('electron');
const pathModule = require('path');
const { ensureHolidayCnLoaded } = require(pathModule.join(__dirname, '../lib/fetchHolidayCn.js'));
const { getCountdowns } = require(pathModule.join(__dirname, '../lib/holidays.js'));
const isMac = process.platform === 'darwin';
let mainWindow = null;
let tray = null;
function createWindow() {
    mainWindow = new electron.BrowserWindow({
        width: 420,
        height: 293,
        show: false,
        frame: true,
        resizable: true,
        fullscreenable: false,
        skipTaskbar: true,
        webPreferences: {
            preload: pathModule.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
        },
    });
    mainWindow.loadFile(pathModule.join(__dirname, '../renderer-dist/index.html'));
    mainWindow.on('blur', () => mainWindow?.hide());
    mainWindow.setMenuBarVisibility(false);
    const logoPath = pathModule.join(__dirname, '../images/logo.png');
    const logoIcon = electron.nativeImage.createFromPath(logoPath);
    if (!logoIcon.isEmpty()) {
        mainWindow.setIcon(logoIcon);
    }
}
function getTrayIcon() {
    const logoPath = pathModule.join(__dirname, '../images/logo.png');
    const logoIcon = electron.nativeImage.createFromPath(logoPath);
    if (!logoIcon.isEmpty())
        return logoIcon;
    const iconName = isMac ? 'trayTemplate.png' : 'tray.ico';
    const icon = electron.nativeImage.createFromPath(pathModule.join(__dirname, '../assets', iconName));
    if (!icon.isEmpty())
        return icon;
    const size = 16;
    const buf = Buffer.alloc(size * size * 4);
    for (let i = 0; i < size * size; i++) {
        buf[i * 4] = 100;
        buf[i * 4 + 1] = 100;
        buf[i * 4 + 2] = 100;
        buf[i * 4 + 3] = 255;
    }
    return electron.nativeImage.createFromBuffer(buf, { width: size, height: size });
}
function createTray() {
    const icon = getTrayIcon();
    tray = new electron.Tray(isMac ? icon : icon.resize({ width: 16, height: 16 }));
    tray.setToolTip('节假日倒计时');
    tray.on('click', () => {
        if (mainWindow) {
            if (mainWindow.isVisible()) {
                mainWindow.hide();
            }
            else {
                showWindowNearTray();
            }
        }
    });
    if (isMac) {
        tray.on('right-click', () => {
            const menu = electron.Menu.buildFromTemplate([
                { label: '显示窗口', click: () => showWindowNearTray() },
                { type: 'separator' },
                { label: '退出', click: () => electron.app.quit() },
            ]);
            tray.popUpContextMenu(menu);
        });
    }
}
function showWindowNearTray() {
    if (!mainWindow || !tray)
        return;
    const bounds = tray.getBounds();
    const win = mainWindow.getBounds();
    let x;
    let y;
    if (isMac) {
        x = Math.round(bounds.x + bounds.width / 2 - win.width / 2);
        y = Math.round(bounds.y + bounds.height + 4);
    }
    else {
        const point = electron.screen.getCursorScreenPoint();
        const display = electron.screen.getDisplayNearestPoint(point);
        const workArea = display.workArea;
        x = Math.round(workArea.x + workArea.width - win.width - 10);
        y = Math.round(workArea.y + workArea.height - win.height - 10);
    }
    mainWindow.setPosition(x, y);
    mainWindow.show();
    mainWindow.focus();
}
electron.app.whenReady().then(() => {
    createTray();
    createWindow();
    electron.ipcMain.handle('get-countdowns', async () => {
        await ensureHolidayCnLoaded();
        return getCountdowns(new Date());
    });
});
electron.app.on('window-all-closed', () => {
    if (!isMac)
        electron.app.quit();
});
electron.app.on('activate', () => {
    if (mainWindow)
        showWindowNearTray();
});
