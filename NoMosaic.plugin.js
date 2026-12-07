/**
 * @name NoMosaic
 * @author Tanza, KingGamingYT, PurelyAndy
 * @description No more mosaic!
 * @version 1.3.9
 * @runAt idle
 * @source https://github.com/KingGamingYT/discord-no-mosaic
 */

const { Data, Webpack, React, Patcher, Utils, DOM, UI, Logger } = new BdApi('NoMosaic');

const { createElement, useState, useMemo, Fragment } = React;
const ModalSystem = Webpack.getMangled(".modalKey?", {
    openModalLazy: Webpack.Filters.byStrings(".modalKey?"),
    openModal: Webpack.Filters.byStrings(",instant:"),
    closeModal: Webpack.Filters.byStrings(".onCloseCallback()"),
    closeAllModals: Webpack.Filters.byStrings(".getState();for")
});
const Button = Webpack.getModule(m => typeof m === "function" && typeof m.Link === "function", { searchExports: true });
const FormSwitch = Webpack.getByStrings('hasIcon', 'switchIconsEnabled', {searchExports: true});
let GridMosaicClasses;
const lodash = Webpack.getByKeys('throttle');
const classnames = Webpack.getByStrings('.toString.toString().includes("[native code]")');
let LaidOutItems;
let LayoutRenderer;

const settings = {
	cssSizeFix: {
		name: "Reduce attachments' sizes",
		note: "Makes attachments 400 pixels wide & 300 pixels tall max like they were originally, rather than 550 pixels.",
        default: true,
        changed: (v) => {
            if (v)
                DOM.addStyle(`shrinkImagesCSS`, shrinkImagesCSS);
            else
                DOM.removeStyle(`shrinkImagesCSS`, shrinkImagesCSS);
        }
	},
    embedCssSizeFix: {
        name: "Uncrop attachments in embeds",
        note: "Uncrops attachments inside of embeds so they will not fill the space of the embed. Expect gaps.",
        default: false,
        changed: (v) => {
            if (v) 
                DOM.addStyle(`galleryShrinkEmbedCSS`, galleryShrinkEmbedCSS);
            else
                DOM.removeStyle(`galleryShrinkEmbedCSS`, galleryShrinkEmbedCSS);
        }
    },
    videoMetadata: {
        name: "Restores video metadata",
        note: "Adds the name and file size back to the top left-hand corner of the video embed like they were originally.",
        default: true,
        changed: (v) => {
            if (v)
                DOM.addStyle(`metadataCSS`, metadataCSS);
            else
                DOM.removeStyle(`metadataCSS`, metadataCSS);
        }
    },
};
const changelog = {
    changelog: [
        {
            "title": "Changes",
            "type" : "improved",
            "items": [
                `Fixed crashing due to missing CSS modules.`,
                `Fixed embeds incorrectly formatting images.`,
                `Fixed videos inside of Components V2 embeds not playing inline.`
            ]
        }
    ]
};

const keyList = [
    ["imageZoom"],
    ["imageWrapper", "loadingOverlay"],
    ["focusLock"],
    ["wrapperControlsHidden"],
    ["hoverButtonGroup"],
    ["visualMediaItemContainer"],
    ["dimensionlessImage"],
    ["imageContent"]
];

let shrinkImagesCSS =
`
.visualMediaItemContainer {
    max-width: 400px !important;
    width: auto;
}
.imageWrapper:has(>a):not(:has(.imagePlaceholder)) {
    width: auto !important;
}
:not(.focusLock) .imageWrapper:not(:has(.imagePlaceholder), .media) {
    max-width: fit-content;
    .loadingOverlay {
        max-height: 300px;
    }
}
.visualMediaItemContainer .imageWrapper:has(.imagePlaceholder) {
    max-width: 400px;
}
.oneByOneGrid {
    max-height: unset !important;
}
`;

let borderRadiusCSS =
`
.oneByOneGridSingle,
.imageDetailsAdded_sda9Fa .imageWrapper,
.visualMediaItemContainer {
    border-radius: 2px !important;
}
`;

let galleryEmbedCSS = 
`
.embedGalleryImagesWrapper {
  border-radius: 4px;
  -moz-column-gap: 4px;
  column-gap: 4px;
  display: grid;
  grid-column: 1/2;
  grid-template-columns: 1fr 1fr;
  margin-top: 16px;
  overflow: hidden;
}
.embedGallerySide {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.embedGallerySide>.imageContent {
  border-radius: 0;
  object-fit: unset;
  display: flex;
  justify-content: center;
  margin: 0;
  max-width: 100%;
  min-height: calc(50% - 2px);
  min-width: 100%;
}
.embedGallerySide>.imageContent:only-child {
  min-height: 100%;
}
.embedGallerySide>.imageContent:nth-child(2) {
  margin-top: 4px;
}
.embedGallerySide>.imageContent>.imageContainer {
  max-height: 100%;
}
.embedGallerySide>.imageContent>.imageContainer>.imageWrapper {
  width: 100% !important;
  max-width: unset !important;
}
.embedGallerySide>.imageContent>.imageContainer>.imageWrapper img {
  height: 100%;
  max-height: 100% !important;
  max-width: 100% !important;
  -o-object-fit: cover;
  object-fit: cover;
  width: 100%;
}
`

let galleryShrinkEmbedCSS = 
`
.embedGallerySide>.imageContent>.imageContainer>.imageWrapper {
  width: auto !important;
  max-width: fit !important;
}
`

let metadataCSS =
`
:has(>*>*>.wrapperControlsHidden>.nm-Metadata)>.hoverButtonGroup {
    transform: translateY(-250%);
}
:has(>*>*>*>.nm-Metadata)>.hoverButtonGroup {
    opacity: 1;
    background-color: transparent !important;
    transition: transform 0.2s cubic-bezier(0.000, 0.665, 0.310, 1.145);
    &:hover {
        transform: none;
    }
}
:has(+.hoverButtonGroup:hover)>*>*>.nm-Metadata {
    transform: none;
}
:has(+.hoverButtonGroup:hover)>*>*>.videoControls {
    transform: none !important;
}
.wrapperControlsHidden > .nm-Metadata {
    transform: translateY(-100%);
}
.nm-Metadata {
    position: absolute;
    top: -10px;
    right: 0px;
    left: 0px;
    background-image: linear-gradient(0deg, transparent, rgba(0, 0, 0, 0.9));
    box-sizing: border-box;
    padding: 22px 12px 12px;
    height: 80px;
    transition: transform 0.2s cubic-bezier(0.000, 0.665, 0.310, 1.145);
}
.nm-MetadataContent {
    flex: 1 1 auto;
    white-space: nowrap;
    overflow: hidden;
}
.nm-MetadataName, .nm-MetadataSize {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}
.nm-MetadataName {
    font-size: 16px;
    font-weight: 500;
    line-height: 20px;
}
.nm-MetadataSize {
    font-size: 12px;
    font-weight: 400;
    margin-top: 1px;
    line-height: 16px;
    opacity: 0.7;
}
`;

function webpackify(css, styles) {
    for (const key in styles) {
        styles[key].value = String(styles[key].value).split(' ', 1)[0];
        let regex = new RegExp(`\\.${key}([\\s,.):>])`, 'g');
        css = css.replace(regex, `.${styles[key].value}$1`);
    }
    return css;
}

function RenderEmbedImages({hiddenSpoiler=false, isVisible=true, that} = {}) {
    const {embed} = that.props;
    const {maxMediaHeight} = that.state;
    if (!embed.images) return null;

    const [img1, img2, img3, img4] = embed.images.map(image => that.renderImage({
        hiddenSpoiler,
        isVisible,
        image,
        isGalleryImage: true,
        allImages: embed.images
    }));

    if (!img1 && !img2 && !img3 && !img4) return null;

    return (
        createElement('div', { className: "embedGalleryImagesWrapper", style: { height: maxMediaHeight } }, [
            createElement('div', { className: "embedGallerySide" },
                img1,
                (img4 && img3)
            ),
            createElement('div', { className: "embedGallerySide" },
                img2,
                (!img4 && img3 && img3),
                (img4 && img4)
            )
        ])
    )
}

function renderComponentsV2AttachmentsPatch(items) {
    if (!items)
        return;
    for (let i = 0; i < items.length; i++) {
        if (!items[i] || !items[i].item || !items[i].item.contentType)
            continue;
        if (!items[i].item.contentType.startsWith('image/'))
            delete items[i].onClick;
    }
    return items;
}

function GroupMedia({items, isInAppComponentsV2=false}) {
    let mediaItems;
	const classes = GridMosaicClasses ?? {};
    const isNonVisualMedia = (e) => "IMAGE" === e || "VIDEO" === e || "CLIP" === e || "VISUAL_PLACEHOLDER" === e;
    const isGroupableMedia = (e) => "NOTHING" === e;
    const {groupableVisualMediaItems, nonGroupableVisualMediaItems, nonVisualMediaItems} = (
        mediaItems = items,
        useMemo(() => {
            let [item, nonVisualMediaItems] = lodash.partition(mediaItems, x => isNonVisualMedia(x.item.type));
            let [groupableVisualMediaItems, nonGroupableVisualMediaItems] = lodash.partition(item, x => isGroupableMedia(x.item.type));
            return {
                groupableVisualMediaItems,
                nonGroupableVisualMediaItems,
                nonVisualMediaItems
            }
        }, [mediaItems])
    )
    const mediaWidth = isInAppComponentsV2 ? 600 : 550;
    mediaItems = isInAppComponentsV2 ? renderComponentsV2AttachmentsPatch(mediaItems) : mediaItems;
    return (
        createElement(Fragment, {}, [
            groupableVisualMediaItems.length > 0 && createElement('div', { className: classnames(classes.visualMediaItemContainer, {
                    [classes.isInAppComponentsV2]: isInAppComponentsV2
                })
            }, createElement(LaidOutItems, {visualMediaItems: groupableVisualMediaItems, maxWidth: mediaWidth })),
            nonGroupableVisualMediaItems.length > 0 && nonGroupableVisualMediaItems.map(x => {
                const footer = x.renderGenericFileComponent({item: x.item, message: x.message});
                return createElement('div', { className: classnames(classes.visualMediaItemContainer, classes.isInAppComponentsV2 && {
                        [classes.isInAppComponentsV2]: isInAppComponentsV2
                    })
                }, createElement(LaidOutItems, {visualMediaItems: [x], maxWidth: mediaWidth }, x.item.uniqueId))
            }),
            nonVisualMediaItems.length > 0 && createElement('div', {className: classes.nonVisualMediaItemContainer},
                nonVisualMediaItems.map(x => createElement('div', {className: classes.nonVisualMediaItem},
                    createElement(LayoutRenderer, {props: x}, x.item.uniqueId)
                ))
            )
        ])
    )
}
module.exports = class NoMosaic {
    constructor(meta) {
        this.meta = meta;
        
        const pastVersion = Data.load("version");
        this.shouldDisplayChangelog = typeof pastVersion === "string" ? pastVersion !== this.meta.version : true;
        Data.save("version", this.meta.version);
    }
    async start() {
        if (this.shouldDisplayChangelog) {
                const SCM = UI.showChangelogModal({
                title: this.meta.name + " Changelog",
                subtitle: this.meta.version,
                changes: changelog.changelog,
                footer: createElement(Button, {
                    onClick: () => {
                        ModalSystem.closeModal(SCM);
                    },
                    children: "Okay",
                    style: { marginLeft: "auto" }
                })
            });
        }
        let attempts = 0;
        const interval = setInterval(() => {
            const styles = {};
            attempts++;
            for (const key of keyList) {
                const module = Webpack.getByKeys(...key);
                if (module) {
                    Object.assign(styles, Object.getOwnPropertyDescriptors(module));
                } else {
                    Logger.warn(`NoMosaic: Failed to find CSS module for keys: ${key.join(', ')}`);
                    if (attempts >= 20) {
                        Logger.error(`NoMosaic: Giving up.`);
                        clearInterval(interval);
                    }
                    return;
                }
            }
            Logger.info(`NoMosaic: Found all CSS modules after ${attempts} attempts.`);
            clearInterval(interval);

            borderRadiusCSS = webpackify(borderRadiusCSS, styles);
            shrinkImagesCSS = webpackify(shrinkImagesCSS, styles);
            metadataCSS = webpackify(metadataCSS, styles);
            galleryEmbedCSS = webpackify(galleryEmbedCSS, styles);
            galleryShrinkEmbedCSS = webpackify(galleryShrinkEmbedCSS, styles);

            DOM.addStyle('galleryEmbedCSS', galleryEmbedCSS);
            DOM.addStyle('borderRadiusCSS', borderRadiusCSS);
            if (Data.load('cssSizeFix'))
                DOM.addStyle('shrinkImagesCSS', shrinkImagesCSS);
            if (Data.load('galleryShrinkEmbedCSS'))
                DOM.addStyle('galleryShrinkEmbedCSS', galleryShrinkEmbedCSS);
            if (Data.load('videoMetadata'))
                DOM.addStyle('metadataCSS', metadataCSS);
        }, 1000);

        const renderAttachmentsPatch = (self, args, ret) => {
            if (!ret || !ret.props || !ret.props.items)
                return;
            for (let i = 0; i < ret.props.items.length; i++) {
                if (!ret.props.items[i] || !ret.props.items[i].item || !ret.props.items[i].item.contentType)
                    continue;
                if (!ret.props.items[i].item.contentType.startsWith('image/'))
                    delete ret.props.items[i].onClick;
            }
            return ret;
        };

        await Webpack.waitForModule(Webpack.Filters.bySource('visualMediaItems', 'isSingleImage')).then((visualMediaItemRenderer) => {
            GridMosaicClasses = Webpack.getByKeys('visualMediaItemContainer');
            LaidOutItems = Webpack.getBySource('visualMediaItems', 'isSingleImage', {declarationFilter: Webpack.Filters.byStrings("itemsForLayout")});
            LayoutRenderer = Webpack.getBySource('visualMediaItems', 'isSingleImage', {declarationFilter: Webpack.Filters.byStrings("isSingleMosaicItem")});
            if (!LaidOutItems || !LayoutRenderer){   // Failed to find required modules
                Logger.error("Failed to find required mosaic modules.");
                UI.showToast("NoMosaic: Failed to find Discord's attachment layout modules.", { type: "error" });
                return;
            }
            Patcher.instead(visualMediaItemRenderer, "A", (that, [props]) => createElement(GroupMedia, {...props}), 
			Patcher.instead(Webpack.getByPrototypeKeys("renderImages", {searchExports: true}).prototype, "renderImages", (that, [props]) => createElement(RenderEmbedImages, {that, ...props})) // return value discarded
		)});

        Patcher.after(Webpack.getModule(x=>x.Ay?.minHeight).Ay.prototype,"componentDidMount", (instance,args,res) => {
            let fileName = instance.props.fileName; 
            let fileSize = instance.props.fileSize;

            const ref = Utils.findInTree(instance,x=>x?.mimeType,{walkable: ['props', 'children', '_owner', 'memoizedProps']})
            if (!ref?.mimeType?.includes('video') || fileName?.endsWith('.m4a'))
                return;
            let playerInstance = instance.mediaRef.current;
            if (playerInstance.parentNode.querySelector(".metadata"))
                return;

            let metadataContainer = DOM.createElement("div", { className: "nm-Metadata" });

            let detailsContainer = DOM.createElement("div", { className: "nm-MetadataContent" });
            let fileNameElement = DOM.createElement("h2", { className: "nm-MetadataName" }, fileName);
            let fileSizeElement = DOM.createElement("p", { className: "nm-MetadataSize" }, fileSize);

            metadataContainer.append(detailsContainer, fileNameElement, fileSizeElement);

            playerInstance.parentNode.insertBefore(metadataContainer, playerInstance.nextSibling);
        });
        Patcher.after(Webpack.getModule(x=>x?.prototype?.renderAttachments,{searchExports: true}).prototype, 'renderAttachments', renderAttachmentsPatch);
    }

    getSettingsPanel() {
        return createElement('div', {style: { display: "flex", flexDirection: "column", gap: "16px" }}, createElement(() => Object.keys(settings).map((key) => {
	        const [state, setState] = useState(Data.load(key));
	        const { name, note, changed } = settings[key];

            return createElement(FormSwitch, {
	        	label: name,
	        	description: note,
	        	checked: state,
	        	onChange: (v) => {
	        		Data.save(key, v);
	        		setState(v);
                    if (changed)
                        changed(v);
	        	}
	        });
        })));
	}

    stop() {
        Patcher.unpatchAll();
        DOM.removeStyle('shrinkImagesCSS', shrinkImagesCSS);
        DOM.removeStyle("galleryEmbedCSS");
        DOM.removeStyle("galleryShrinkEmbedCSS");
        DOM.removeStyle('metadataCSS', metadataCSS);
        DOM.removeStyle('borderRadiusCSS', borderRadiusCSS);
    }
};