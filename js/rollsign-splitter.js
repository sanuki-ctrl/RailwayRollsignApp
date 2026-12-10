
const controllers = new WeakMap();

/*
 * 画像の読み込みとサイズ取得
 */
function loadImage(dataUrl) {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () =>
            reject(new Error("画像を読み込めませんでした。"));

        image.src = dataUrl;
    });
}

export async function getImageDimensions(dataUrl) {
    const image = await loadImage(dataUrl);

    return [
        image.naturalWidth,
        image.naturalHeight
    ];
}


/*
 * 分割線のドラッグ操作
 *
 * axis:
 * x = 左右に並ぶコマ（縦線）
 * y = 上下に並ぶコマ（横線）
 */
export function attachSplitter(
    element,
    dotNet,
    axis,
    initialPositions
) {
    if (!element) return;

    controllers.get(element)?.abort();

    const controller = new AbortController();

    controllers.set(element, controller);

    const positions = [...initialPositions];

    const handles = element.querySelectorAll(
        ".rs-splitter-handle"
    );

    handles.forEach((handle) => {

        handle.addEventListener("pointerdown", (event) => {

            event.preventDefault();

            const index = Number(handle.dataset.index);

            if (!Number.isInteger(index)) return;

            try {
                handle.setPointerCapture(event.pointerId);
            } catch {
                return;
            }

            const move = (moveEvent) => {

                const rect = element.getBoundingClientRect();

                const size = axis === "x"
                    ? rect.width
                    : rect.height;

                if (size <= 0) return;

                const coordinate = axis === "x"
                    ? moveEvent.clientX - rect.left
                    : moveEvent.clientY - rect.top;

                let value = coordinate / size;

                const min = index === 0
                    ? 0.01
                    : positions[index - 1] + 0.01;

                const max = index === positions.length - 1
                    ? 0.99
                    : positions[index + 1] - 0.01;

                value = Math.max(min, Math.min(max, value));

                positions[index] = value;

                if (axis === "x") {
                    handle.style.left =
                        `${value * 100}%`;
                } else {
                    handle.style.top =
                        `${value * 100}%`;
                }
            };


            const finish = async () => {

                handle.removeEventListener(
                    "pointermove",
                    move
                );

                handle.removeEventListener(
                    "pointerup",
                    finish
                );

                handle.removeEventListener(
                    "pointercancel",
                    finish
                );

                try {
                    await dotNet.invokeMethodAsync(
                        "UpdateBoundary",
                        index,
                        positions[index]
                    );
                } catch (error) {
                    console.error(
                        "分割線の更新に失敗しました。",
                        error
                    );
                }
            };


            handle.addEventListener(
                "pointermove",
                move
            );

            handle.addEventListener(
                "pointerup",
                finish
            );

            handle.addEventListener(
                "pointercancel",
                finish
            );

        }, {
            signal: controller.signal
        });

    });
}


/*
 * 画像を指定範囲で切り抜く
 *
 * 結果はPNG形式で出力する。
 *
 * x, y, width, height は0～1の割合。
 */
export async function cropToPng(
    dataUrl,
    x,
    y,
    width,
    height
) {
    const image = await loadImage(dataUrl);

    const sourceX = Math.round(
        x * image.naturalWidth
    );

    const sourceY = Math.round(
        y * image.naturalHeight
    );

    const endX = Math.round(
        (x + width) * image.naturalWidth
    );

    const endY = Math.round(
        (y + height) * image.naturalHeight
    );

    const cropWidth = endX - sourceX;
    const cropHeight = endY - sourceY;

    if (cropWidth < 1 || cropHeight < 1) {
        throw new Error("分割範囲が小さすぎます。");
    }

    const canvas = document.createElement("canvas");

    canvas.width = cropWidth;
    canvas.height = cropHeight;

    const context = canvas.getContext("2d");

    if (!context) {
        throw new Error("画像処理を開始できません。");
    }

    context.drawImage(
        image,
        sourceX,
        sourceY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight
    );

    return canvas.toDataURL("image/png");
}
