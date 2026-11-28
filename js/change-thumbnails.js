function isArtworkUrl(url = location.href) {
    const pathname = new URL(url).pathname;
    return /^\/artworks\/[^/]+\/?$/.test(pathname);
}

function isDashboardWorksUrl(url = location.href) {
    const pathname = new URL(url).pathname;
    return /^\/dashboard\/works\/?$/.test(pathname);
}

/* TODO: テストケースほしい。。 */
function fitImageToPopup(img) {
    const src = isDashboardWorksUrl()
        ? img.src
            .replace(/\/c\/[^/]+\//, "/c/250x250_80_a2/")
            .replace(/(square|master)1200/, "custom1200")
            .replace("img-master", "custom-thumb")
        : img.src
            .replace(/\/c\/[^/]+\//, "/c/240x480/")
            .replace(/(square|custom)1200/, "master1200")
            .replace("custom-thumb", "img-master");
    if (img.src !== src) img.src = src;
    img.style.objectFit = "contain";
    img.style.objectPosition = "center center";
}

function fitImagesWithin(node) {
    if (node.nodeType !== 1) return;
    if (node.localName === "img") fitImageToPopup(node);
    node.querySelectorAll("img").forEach(fitImageToPopup);
}

const bookmarkedArtworksUrl = "https://www.pixiv.net/users/1770520/bookmarks/artworks";
let onBookmarkedArtworksPage = false;

function shouldObserveThumbnailImages() {
    return location.href.startsWith(bookmarkedArtworksUrl) || isDashboardWorksUrl();
}

const imageObserver = new MutationObserver(mutations => {
    if (!shouldObserveThumbnailImages()) {
        updateBookmarkedArtworksPage();
        return;
    }

    mutations.forEach(mutation => {
        if (mutation.type === "attributes") {
            if (mutation.target.localName === "img") fitImageToPopup(mutation.target);
            return;
        }
        mutation.addedNodes.forEach(fitImagesWithin);
    });
});

function updateBookmarkedArtworksPage() {
    const shouldObserve = shouldObserveThumbnailImages();
    if (shouldObserve === onBookmarkedArtworksPage) return;

    onBookmarkedArtworksPage = shouldObserve;
    if (shouldObserve) {
        fitImagesWithin(document.documentElement);
        imageObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["src"],
            childList: true,
            subtree: true,
        });
    } else {
        imageObserver.disconnect();
    }
}

window.addEventListener("popstate", updateBookmarkedArtworksPage);
window.addEventListener("hashchange", updateBookmarkedArtworksPage);
window.setInterval(updateBookmarkedArtworksPage, 500);
updateBookmarkedArtworksPage();

document.addEventListener("keydown", event => {
    if (event.key.toLowerCase() === "s" && event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey && !event.repeat && !event.isComposing) {
        event.preventDefault();
        document.querySelectorAll("img").forEach(img => {
            if (!img.src.includes("1200")) return;

            fitImageToPopup(img);
        });
        return;
    }

    if (event.key !== "Escape" || event.repeat || event.isComposing) return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    if (!isArtworkUrl()) return;

    event.preventDefault();
    history.back();
});
