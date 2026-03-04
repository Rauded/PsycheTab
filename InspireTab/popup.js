document.getElementById('open-settings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
});

document.getElementById('open-kofi').addEventListener('click', () => {
    chrome.tabs.create({ url: "https://ko-fi.com/rauded" });
});