
/*
 * Railway Rollsign Simulator
 * 幕回しアニメーション
 */


/* =================================
   画像情報の取得
================================= */

async function loadImageInfo(dataUrl) {

    const image = new Image();

    image.src = dataUrl;

    if (typeof image.decode === "function") {
        await image.decode();
    } else {
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
        });
    }

    return {
        width: image.naturalWidth,
        height: image.naturalHeight
    };
}


/* =================================
   スクロール用画像を作成
================================= */

function createScrollFrame(dataUrl, width, height) {

    const frame = document.createElement("div");

    frame.className = "rs-scroll-frame";

    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;

    const image = document.createElement("img");

    image.className = "rs-scroll-image";

    image.src = dataUrl;

    image.draggable = false;

    image.alt = "";

    frame.appendChild(image);

    return frame;
}


/* =================================
   画像サイズを計算
================================= */

function calculateDisplaySize(
    naturalWidth,
    naturalHeight,
    maxWidth,
    maxHeight
) {

    // 元画像の縦横比を維持して表示領域に合わせる
    // 小さい画像もプレビューサイズに合わせて拡大する
    const scale = Math.min(
        maxWidth / naturalWidth,
        maxHeight / naturalHeight
    );

    return {
        width: Number(
            (naturalWidth * scale).toFixed(3)
        ),

        height: Number(
            (naturalHeight * scale).toFixed(3)
        )
    };
}

/* =================================
   LED式：消灯レイヤー
================================= */

const ledBlackoutLayers = new WeakMap();


export function beginLedBlackout(container) {

    if (!container) return;

    endLedBlackoutImmediately(container);

    const blackout = document.createElement("div");

    blackout.className = "rs-led-blackout";

    container.appendChild(blackout);

    ledBlackoutLayers.set(container, blackout);
}


export async function endLedBlackout(container) {

    if (!container) return;

    const blackout = ledBlackoutLayers.get(container);

    if (!blackout) return;

    await new Promise(resolve => {

        requestAnimationFrame(() => {
            requestAnimationFrame(resolve);
        });

    });

    blackout.remove();

    ledBlackoutLayers.delete(container);
}


function endLedBlackoutImmediately(container) {

    const blackout = ledBlackoutLayers.get(container);

    if (blackout) {
        blackout.remove();
        ledBlackoutLayers.delete(container);
    }
}


/* =================================
   連結スクロールアニメーション
================================= */

async function animateContinuousScroll(
    container,
    fromUrl,
    toUrl,
    axis,
    direction,
    duration
) {

    if (container.clientWidth <= 0 ||
        container.clientHeight <= 0) {
        return;
    }


    // 表示領域の寸法
    const viewportWidth = container.clientWidth;
    const viewportHeight = container.clientHeight;


    // 元画像の実寸
    const fromInfo = await loadImageInfo(fromUrl);
    const toInfo = await loadImageInfo(toUrl);


    // 通常プレビューと同じ表示制限
    const maxWidth = viewportWidth;

    const maxHeight = Math.max(
        1,
        viewportHeight * 0.88
    );

    // 各画像の実際の表示サイズ
    const fromSize = calculateDisplaySize(
        fromInfo.width,
        fromInfo.height,
        maxWidth,
        maxHeight
    );

    const toSize = calculateDisplaySize(
        toInfo.width,
        toInfo.height,
        maxWidth,
        maxHeight
    );


    // スクロールの順序を決める
    const firstUrl = direction > 0
        ? fromUrl
        : toUrl;

    const secondUrl = direction > 0
        ? toUrl
        : fromUrl;

    const firstSize = direction > 0
        ? fromSize
        : toSize;

    const secondSize = direction > 0
        ? toSize
        : fromSize;


    // 画像を作成
    const firstFrame = createScrollFrame(
        firstUrl,
        firstSize.width,
        firstSize.height
    );

    const secondFrame = createScrollFrame(
        secondUrl,
        secondSize.width,
        secondSize.height
    );


    // ---------------------------------
    // トラックを作成
    // ---------------------------------

    const track = document.createElement("div");

    track.className = "rs-scroll-track";

    track.style.display = "flex";

    track.style.flexDirection =
        axis === "horizontal"
            ? "row"
            : "column";

    track.style.alignItems = "center";

    track.style.justifyContent = "flex-start";

    track.style.gap = "0px";

    track.style.padding = "0px";

    track.style.margin = "0px";

    track.style.border = "0px";

    track.style.position = "absolute";

    track.style.flexWrap = "nowrap";

    track.appendChild(firstFrame);
    track.appendChild(secondFrame);


    // ---------------------------------
    // レイヤーを作成
    // ---------------------------------

    const layer = document.createElement("div");

    layer.className = "rs-transition-layer";

    layer.appendChild(track);

    container.appendChild(layer);


    let distance = 0;
    let startX = 0;
    let startY = 0;
    let movement = 0;


    // ---------------------------------
    // 左右スクロール
    // ---------------------------------

    if (axis === "horizontal") {

        const trackHeight = Math.max(
            firstSize.height,
            secondSize.height
        );

        distance =
            (firstSize.width + secondSize.width) / 2;


        // 現在の画像を中央に配置
        startX = direction > 0

            ? viewportWidth / 2 - firstSize.width / 2

            : viewportWidth / 2
            - firstSize.width
            - secondSize.width / 2;


        startY =
            (viewportHeight - trackHeight) / 2;


        movement = direction > 0
            ? -distance
            : distance;

    }


    // ---------------------------------
    // 上下スクロール
    // ---------------------------------

    else {

        const trackWidth = Math.max(
            firstSize.width,
            secondSize.width
        );

        distance =
            (firstSize.height + secondSize.height) / 2;


        startX =
            (viewportWidth - trackWidth) / 2;


        // 現在の画像を中央に配置
        startY = direction > 0

            ? viewportHeight / 2 - firstSize.height / 2

            : viewportHeight / 2
            - firstSize.height
            - secondSize.height / 2;


        movement = direction > 0
            ? -distance
            : distance;

    }


    // ---------------------------------
    // ピクセル単位で配置
    // ---------------------------------

    track.style.left = `${startX}px`;

    track.style.top = `${startY}px`;

    track.style.transform = "translate(0px, 0px)";


    // レイアウトを確定
    track.getBoundingClientRect();


    // ---------------------------------
    // アニメーション
    // ---------------------------------

    const transformEnd = axis === "horizontal"

        ? `translateX(${movement}px)`

        : `translateY(${movement}px)`;


    const animation = track.animate(

        [
            {
                transform: "translate(0px, 0px)"
            },

            {
                transform: transformEnd
            }
        ],

        {
            duration: Math.max(120, duration),

            easing: "linear",

            fill: "forwards"
        }

    );


    try {

        await animation.finished;

    }

    finally {

        animation.cancel();

        layer.remove();

    }

}


/* =================================
   回転式専用画像
================================= */

function createRotationFrame(dataUrl) {

    const frame = document.createElement("div");

    frame.className = "rs-rotation-frame";

    const image = document.createElement("img");

    image.className = "rs-rotation-image";

    image.src = dataUrl;

    image.draggable = false;

    frame.appendChild(image);

    return frame;
}


/* =================================
   回転式アニメーション
================================= */

async function animateRotary(
    container,
    fromUrl,
    toUrl,
    axis,
    direction,
    duration
) {

    const layer = document.createElement("div");

    layer.className =
        "rs-transition-layer rs-transition-layer-overlay";


    const outgoing = createRotationFrame(fromUrl);

    const incoming = createRotationFrame(toUrl);


    layer.appendChild(outgoing);
    layer.appendChild(incoming);

    layer.style.perspective = "900px";

    container.appendChild(layer);


    try {

        await Promise.all([
            outgoing.querySelector("img").decode(),
            incoming.querySelector("img").decode()
        ]);

        const rotationAxis =
            axis === "horizontal" ? "Y" : "X";

        const incomingAngle =
            direction > 0 ? -90 : 90;

        const outgoingAngle =
            direction > 0 ? 90 : -90;

        const timing = {
            duration,
            easing: "ease-in-out",
            fill: "forwards"
        };

        const animations = [

            outgoing.animate(
                [
                    {
                        transform:
                            `rotate${rotationAxis}(0deg)`,
                        opacity: 1
                    },
                    {
                        transform:
                            `rotate${rotationAxis}(${outgoingAngle}deg)`,
                        opacity: 0
                    }
                ],
                timing
            ),

            incoming.animate(
                [
                    {
                        transform:
                            `rotate${rotationAxis}(${incomingAngle}deg)`,
                        opacity: 0
                    },
                    {
                        transform:
                            `rotate${rotationAxis}(0deg)`,
                        opacity: 1
                    }
                ],
                timing
            )

        ];

        await Promise.all(
            animations.map(animation =>
                animation.finished.catch(() => { })
            )
        );

    }

    finally {

        layer.remove();

    }

}


/* =================================
   メインアニメーション
================================= */

export async function animateTransition(
    container,
    fromUrl,
    toUrl,
    displayType,
    axis,
    direction,
    effect,
    duration
) {

    if (!container || !fromUrl || !toUrl) {
        return;
    }

    if (fromUrl === toUrl) {
        return;
    }

    const safeDuration = Math.max(
        120,
        Math.min(3000, Number(duration) || 300)
    );

    // ロール式
    if (displayType === "roll") {

        await animateContinuousScroll(
            container,
            fromUrl,
            toUrl,
            axis,
            direction,
            safeDuration
        );

        return;
    }


    // LED式
    if (displayType === "led") {

        if (effect === "scroll") {

            await animateContinuousScroll(
                container,
                fromUrl,
                toUrl,
                "horizontal",
                direction,
                safeDuration
            );

        }

        return;
    }


    // 回転式
    if (displayType === "rotary") {

        await animateRotary(
            container,
            fromUrl,
            toUrl,
            axis,
            direction,
            safeDuration
        );

    }

}

/* =====================================
   指定番号までの連続幕回し
===================================== */

const continuousTargetSessions = new WeakMap();


async function loadTargetImage(url) {
    const image = new Image();
    image.src = url;

    if (typeof image.decode === "function") {
        await image.decode();
    } else {
        await new Promise((resolve, reject) => {
            image.onload = resolve;
            image.onerror = reject;
        });
    }

    return {
        width: image.naturalWidth,
        height: image.naturalHeight
    };
}


function calculateTargetImageSize(
    width,
    height,
    maxWidth,
    maxHeight
) {
    const scale = Math.min(
        maxWidth / width,
        maxHeight / height
    );

    return {
        width: Math.max(1, width * scale),
        height: Math.max(1, height * scale)
    };
}


function createTargetFrame(url, size) {
    const frame = document.createElement("div");

    frame.style.width = `${size.width}px`;
    frame.style.height = `${size.height}px`;

    frame.style.flex = "0 0 auto";
    frame.style.padding = "0";
    frame.style.margin = "0";
    frame.style.border = "0";

    frame.style.display = "flex";
    frame.style.alignItems = "center";
    frame.style.justifyContent = "center";

    frame.style.overflow = "hidden";
    frame.style.boxSizing = "border-box";

    const image = document.createElement("img");

    image.src = url;

    image.style.width = "100%";
    image.style.height = "100%";

    image.style.maxWidth = "none";
    image.style.maxHeight = "none";

    image.style.objectFit = "fill";

    image.style.display = "block";
    image.style.margin = "0";
    image.style.padding = "0";
    image.style.border = "0";

    image.draggable = false;

    frame.appendChild(image);

    return frame;
}


/*
 * 指定番号までのアニメーションを一度に作成する
 */
export async function startContinuousTargetPlayback(
    container,
    imageUrls,
    startIndex,
    targetIndex,
    direction,
    axis,
    frameDuration,
    dotNet
) {
    if (!container || !imageUrls || imageUrls.length < 2) {
        return false;
    }

    const count = imageUrls.length;

    if (startIndex < 0 || startIndex >= count ||
        targetIndex < 0 || targetIndex >= count) {
        return false;
    }

    // 既存セッションを終了
    stopContinuousTargetPlayback(container);

    direction = direction < 0 ? -1 : 1;

    // 再生順を作成
    const path = [startIndex];

    let cursor = startIndex;

    while (cursor !== targetIndex && path.length <= count) {
        cursor = (cursor + direction + count) % count;
        path.push(cursor);
    }

    if (path[path.length - 1] !== targetIndex) {
        return false;
    }

    const steps = path.length - 1;

    if (steps <= 0) {
        return false;
    }

    // 画像をすべて先に読み込む
    const infos = await Promise.all(
        path.map(index => loadTargetImage(imageUrls[index]))
    );

    const viewportWidth = container.clientWidth;
    const viewportHeight = container.clientHeight;

    if (viewportWidth <= 0 || viewportHeight <= 0) {
        throw new Error("プレビュー領域のサイズを取得できません。");
    }

    const maxWidth = viewportWidth;
    const maxHeight = Math.max(1, viewportHeight * 0.88);

    const sizes = infos.map(info =>
        calculateTargetImageSize(
            info.width,
            info.height,
            maxWidth,
            maxHeight
        )
    );

    // 逆方向の場合はDOM上の順番を反転
    const domIndices = direction > 0
        ? [...path]
        : [...path].reverse();

    const domSizes = direction > 0
        ? [...sizes]
        : [...sizes].reverse();

    const dimensionKey = axis === "horizontal"
        ? "width"
        : "height";

    // 各画像の前までの累積寸法
    const prefixes = [0];

    for (let i = 0; i < domSizes.length; i++) {
        prefixes.push(
            prefixes[i] + domSizes[i][dimensionKey]
        );
    }

    // 現在表示中の画像のDOM位置
    const currentDomIndex = direction > 0
        ? 0
        : steps;

    const currentSize = domSizes[currentDomIndex];

    // 画像を画面中央に置くための初期位置
    let initialOffset;

    if (axis === "horizontal") {
        initialOffset =
            viewportWidth / 2
            - prefixes[currentDomIndex]
            - currentSize.width / 2;
    } else {
        initialOffset =
            viewportHeight / 2
            - prefixes[currentDomIndex]
            - currentSize.height / 2;
    }


    // トラック作成
    const track = document.createElement("div");

    track.style.position = "absolute";

    track.style.display = "flex";

    track.style.flexDirection =
        axis === "horizontal" ? "row" : "column";

    track.style.alignItems = "center";

    track.style.justifyContent = "flex-start";

    track.style.gap = "0";

    track.style.margin = "0";
    track.style.padding = "0";
    track.style.border = "0";

    track.style.flexWrap = "nowrap";

    track.style.boxSizing = "content-box";

    track.style.willChange = "transform";


    const totalLength = prefixes[prefixes.length - 1];

    if (axis === "horizontal") {
        track.style.width = `${totalLength}px`;
        track.style.height = `${maxHeight}px`;

        track.style.left = `${initialOffset}px`;
        track.style.top =
            `${(viewportHeight - maxHeight) / 2}px`;
    } else {
        track.style.width = `${maxWidth}px`;
        track.style.height = `${totalLength}px`;

        track.style.left =
            `${(viewportWidth - maxWidth) / 2}px`;

        track.style.top = `${initialOffset}px`;
    }


    // 全コマをトラックに追加
    for (let i = 0; i < domIndices.length; i++) {
        track.appendChild(
            createTargetFrame(
                imageUrls[domIndices[i]],
                domSizes[i]
            )
        );
    }


    // 外側の表示レイヤー
    const layer = document.createElement("div");

    layer.className = "rs-transition-layer";

    layer.style.position = "absolute";
    layer.style.inset = "0";

    layer.style.width = "100%";
    layer.style.height = "100%";

    layer.style.overflow = "hidden";

    layer.style.padding = "0";
    layer.style.margin = "0";
    layer.style.border = "0";

    layer.style.background = "#070a0d";

    layer.style.zIndex = "10";

    layer.appendChild(track);

    container.appendChild(layer);


    // 1コマずつの移動量をキーフレーム化
    const keyframes = [];

    for (let step = 0; step <= steps; step++) {

        const frameIndex = direction > 0
            ? step
            : steps - step;

        const frameSize = domSizes[frameIndex];

        const center = axis === "horizontal"
            ? viewportWidth / 2
            : viewportHeight / 2;

        const translation =
            center
            - initialOffset
            - prefixes[frameIndex]
            - frameSize[dimensionKey] / 2;

        const transform = axis === "horizontal"
            ? `translateX(${translation}px)`
            : `translateY(${translation}px)`;

        keyframes.push({
            transform,
            offset: step / steps,
            easing: "linear"
        });
    }


    const interval = Math.max(
        250,
        Math.min(3000, Number(frameDuration) || 900)
    );

    // 全コマを1本のアニメーションとして実行
    const animation = track.animate(
        keyframes,
        {
            duration: interval * steps,
            easing: "linear",
            fill: "forwards"
        }
    );


    const session = {
        animation,
        layer,
        stopped: false,
        lastReportedStep: 0,
        animationFrame: null
    };

    continuousTargetSessions.set(container, session);


    // コマ番号の進捗通知
    function monitorProgress() {

        if (session.stopped) return;

        if (continuousTargetSessions.get(container) !== session) {
            return;
        }

        if (animation.playState === "paused") {
            return;
        }

        const elapsed = Number(animation.currentTime || 0);

        const completedSteps = Math.min(
            steps,
            Math.floor(elapsed / interval)
        );

        if (completedSteps > session.lastReportedStep) {

            session.lastReportedStep = completedSteps;

            const index = path[completedSteps];

            dotNet.invokeMethodAsync(
                "UpdateContinuousTargetProgress",
                index
            ).catch(error => {
                console.error("進捗通知に失敗しました。", error);
            });
        }

        if (animation.playState !== "finished" &&
            animation.playState !== "idle") {
            session.animationFrame =
                requestAnimationFrame(monitorProgress);
        }
    }
        
    session.monitorProgress = monitorProgress;
    session.animationFrame =
        requestAnimationFrame(monitorProgress);


    // 完了時の処理
    animation.finished.then(async () => {

        if (session.stopped) return;

        session.stopped = true;

        if (session.animationFrame !== null) {
            cancelAnimationFrame(session.animationFrame);
        }

        layer.remove();

        continuousTargetSessions.delete(container);

        await dotNet.invokeMethodAsync(
            "CompleteContinuousTargetPlayback",
            targetIndex
        );

    }).catch(() => {
        // 一時停止・終了時のキャンセルは正常処理
    });

    return true;
}


/* =====================================
   一時停止・再開・終了
===================================== */

export function pauseContinuousTargetPlayback(container) {

    const session = continuousTargetSessions.get(container);

    if (!session || session.stopped) return false;

    session.animation.pause();

    return true;
}


export function resumeContinuousTargetPlayback(container) {

    const session = continuousTargetSessions.get(container);

    if (!session || session.stopped) {
        return false;
    }

    session.animation.play();

    if (session.monitorProgress) {
        session.animationFrame =
            requestAnimationFrame(session.monitorProgress);
    }

    return true;
}

export function stopContinuousTargetPlayback(container) {

    const session = continuousTargetSessions.get(container);

    if (!session) return;

    session.stopped = true;

    if (session.animationFrame !== null) {
        cancelAnimationFrame(session.animationFrame);
    }

    session.animation.cancel();

    session.layer.remove();

    continuousTargetSessions.delete(container);
}

/* =========================================
   タッチ・マウス・キーボード操作
========================================= */

const userControlSessions = new WeakMap();


export function attachUserControls(container, dotNet) {

    if (!container) return;

    // 既存のイベントを解除
    disposeUserControls(container);

    const controller = new AbortController();

    let pointerState = null;

    let longPressTimer = null;


    function invoke(method, ...args) {
        dotNet.invokeMethodAsync(method, ...args)
            .catch(error => {
                console.error(
                    "操作イベントの通知に失敗しました。",
                    error
                );
            });
    }


    function clearLongPressTimer() {

        if (longPressTimer !== null) {
            clearTimeout(longPressTimer);
            longPressTimer = null;
        }
    }


    function getSideDirection(clientX) {

        const rect = container.getBoundingClientRect();

        return clientX < rect.left + rect.width / 2
            ? -1
            : 1;
    }


    // -------------------------------------
    // ポインター開始
    // -------------------------------------

    function onPointerDown(event) {

        if (event.pointerType === "mouse" &&
            event.button !== 0) {
            return;
        }

        if (event.target.closest(
            "button, input, select, textarea, a"
        )) {
            return;
        }

        event.preventDefault();

        pointerState = {
            pointerId: event.pointerId,

            startX: event.clientX,
            startY: event.clientY,

            direction: getSideDirection(event.clientX),

            longPressed: false
        };

        try {
            container.setPointerCapture(event.pointerId);
        } catch {
            // Pointer Capture非対応時
        }


        // 500ms以上押した場合は長押し
        longPressTimer = setTimeout(() => {

            if (!pointerState) return;

            pointerState.longPressed = true;

            invoke(
                "OnLongPressStart",
                pointerState.direction
            );

        }, 500);

    }


    // -------------------------------------
    // ポインター移動
    // -------------------------------------

    function onPointerMove(event) {

        if (!pointerState) return;

        const dx =
            event.clientX - pointerState.startX;

        const dy =
            event.clientY - pointerState.startY;


        // 一定以上動いた場合は長押しを解除
        if (Math.abs(dx) > 15 ||
            Math.abs(dy) > 15) {

            clearLongPressTimer();
        }

    }


    // -------------------------------------
    // ポインター終了
    // -------------------------------------

    function onPointerUp(event) {

        if (!pointerState) return;

        clearLongPressTimer();

        const state = pointerState;

        pointerState = null;


        const dx =
            event.clientX - state.startX;

        const dy =
            event.clientY - state.startY;


        // 長押し終了
        if (state.longPressed) {

            invoke("OnLongPressEnd");

            return;
        }


        // スワイプ
        if (Math.max(
            Math.abs(dx),
            Math.abs(dy)
        ) >= 40) {

            const direction =
                Math.abs(dx) >= Math.abs(dy)

                    ? (dx < 0 ? 1 : -1)

                    : (dy < 0 ? 1 : -1);


            invoke("OnSwipe", direction);

            return;
        }


        // タップ
        invoke("OnTap", state.direction);

    }


    // -------------------------------------
    // ポインターキャンセル
    // -------------------------------------

    function onPointerCancel() {

        clearLongPressTimer();

        if (pointerState?.longPressed) {
            invoke("OnLongPressEnd");
        }

        pointerState = null;
    }


    // -------------------------------------
    // キーボード
    // -------------------------------------

    function onKeyDown(event) {

        const target = event.target;

        if (target instanceof HTMLElement) {

            const tag = target.tagName.toLowerCase();

            if (
                tag === "input" ||
                tag === "textarea" ||
                tag === "select" ||
                tag === "button" ||
                target.isContentEditable
            ) {
                return;
            }

        }


        if (
            event.code === "Space" ||
            event.key === " "
        ) {

            event.preventDefault();

            // キーリピートを防止
            if (!event.repeat) {
                invoke("OnKeyboard", "toggle");
            }

            return;
        }


        if (event.key === "ArrowLeft") {

            event.preventDefault();

            if (!event.repeat) {
                invoke("OnKeyboard", "previous");
            }

            return;
        }


        if (event.key === "ArrowRight") {

            event.preventDefault();

            if (!event.repeat) {
                invoke("OnKeyboard", "next");
            }

        }

    }


    // -------------------------------------
    // イベント登録
    // -------------------------------------

    container.style.touchAction = "none";

    container.addEventListener(
        "pointerdown",
        onPointerDown,
        {
            signal: controller.signal,
            passive: false
        }
    );

    container.addEventListener(
        "pointermove",
        onPointerMove,
        {
            signal: controller.signal
        }
    );

    container.addEventListener(
        "pointerup",
        onPointerUp,
        {
            signal: controller.signal
        }
    );

    container.addEventListener(
        "pointercancel",
        onPointerCancel,
        {
            signal: controller.signal
        }
    );

    container.addEventListener(
        "contextmenu",
        event => event.preventDefault(),
        {
            signal: controller.signal
        }
    );

    document.addEventListener(
        "keydown",
        onKeyDown,
        {
            signal: controller.signal
        }
    );


    userControlSessions.set(container, {
        controller,
        clearLongPressTimer,
        onPointerCancel
    });

}


/* =========================================
   操作イベント解除
========================================= */

export function disposeUserControls(container) {

    const session = userControlSessions.get(container);

    if (!session) return;

    session.clearLongPressTimer();

    session.onPointerCancel();

    session.controller.abort();

    userControlSessions.delete(container);

}


/* =========================================
   全画面表示
========================================= */

export async function togglePreviewFullscreen(container) {

    if (!container) return false;

    try {

        if (document.fullscreenElement === container) {

            await document.exitFullscreen();

            return false;
        }


        if (document.fullscreenElement) {
            await document.exitFullscreen();
        }


        await container.requestFullscreen({
            navigationUI: "hide"
        });

        return true;

    }
    catch (error) {

        console.error(
            "全画面表示に失敗しました。",
            error
        );

        return false;

    }

}


// =====================================
// ZIPプロジェクトのダウンロード
// =====================================

export function downloadProjectZip(fileName, base64) {
    const binary = atob(base64);

    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob(
        [bytes],
        { type: "application/zip" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}