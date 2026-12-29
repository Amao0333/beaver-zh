import { uiText } from '../../src/utils/uiText';

export interface InfoItem {
    title: string;
    description?: string;
    url?: string;
    tooltip?: string;
}

export const infoItemList: InfoItem[] = [
    {
        title: uiText("File not synced with Beaver", "文件未同步到 Beaver"),
        url: "https://github.com/jlegewie/beaver-zotero/wiki/Syncing-error-in-Beaver",
        tooltip: uiText("Get help with this error", "获取有关此错误的帮助"),
    }
];

export const getInfoItemByTitle = (title: string): InfoItem | undefined => {
    return infoItemList.find((item) => item.title === title);
};