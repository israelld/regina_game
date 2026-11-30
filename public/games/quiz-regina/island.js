'use strict';

const islandStops = [[48, 157], [103, 165], [161, 150], [229, 164], [271, 122],
    [229, 82], [163, 102], [99, 81], [62, 45]];

function drawIsland(canvas) {
    const ctx = canvas.getContext('2d');
    const land = [[22, 48], [43, 24], [76, 16], [108, 28], [130, 48], [155, 47],
        [179, 29], [221, 23], [252, 41], [288, 50], [308, 79], [301, 107], [310, 133],
        [287, 163], [255, 180], [222, 191], [185, 179], [150, 188], [113, 198],
        [74, 184], [39, 185], [17, 164], [12, 132], [23, 105], [13, 79]];

    function shape(points, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fill();
    }

    function rect(x, y, w, h, color) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, w, h);
    }

    rect(0, 0, 320, 208, '#187b89');
    for (let y = 5; y < 208; y += 12) {
        for (let x = y % 17; x < 320; x += 21) {
            rect(x, y, 7, 1, '#40a7a0');
            rect(x + 4, y + 2, 5, 1, '#216e81');
        }
    }
    shape(land.map(([x, y]) => [x, y + 7]), '#3b504b');
    shape(land.map(([x, y]) => [x, y + 3]), '#f6d39a');
    shape(land, '#ca8c50');
    shape([[21, 128], [64, 100], [121, 108], [168, 122], [224, 108], [286, 115], [294, 135],
        [263, 171], [218, 182], [179, 171], [113, 189], [48, 173], [23, 156]], '#849b58');
    shape([[26, 55], [45, 31], [76, 23], [110, 43], [126, 66], [91, 74], [58, 66], [34, 92]], '#c66749');
    shape([[150, 63], [179, 38], [222, 28], [257, 52], [288, 63], [300, 86], [273, 102], [216, 64]], '#aa663e');

    // Chapadas em camadas e lagoa no centro da ilha.
    for (const [x, y, w] of [[31, 65, 24], [86, 42, 26], [170, 53, 29], [248, 59, 36], [271, 89, 21]]) {
        shape([[x, y], [x + 6, y - 11], [x + w - 6, y - 11], [x + w, y], [x + w - 3, y + 10], [x + 3, y + 10]], '#724a37');
        shape([[x, y], [x + 6, y - 11], [x + w - 6, y - 11], [x + w, y], [x + w - 5, y + 2], [x + 4, y + 2]], '#e9a46d');
        rect(x + 8, y - 7, w - 16, 2, '#f6c48a');
    }
    shape([[113, 119], [123, 112], [146, 115], [154, 124], [144, 133], [118, 132], [109, 127]], '#e8c892');
    shape([[114, 119], [124, 115], [145, 118], [150, 124], [142, 130], [119, 129], [112, 126]], '#258a8e');
    rect(123, 122, 12, 2, '#64c3af');

    function route(color, width) {
        ctx.beginPath();
        islandStops.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    }
    route('#81583c', 7);
    route('#f5cf88', 4);

    for (const [x, y] of [[34, 125], [70, 119], [78, 142], [122, 163], [190, 159], [243, 142],
        [280, 145], [187, 123], [207, 98], [134, 83], [76, 97], [48, 96], [292, 108]]) {
        rect(x + 3, y + 2, 2, 8, '#59453a');
        rect(x + 1, y, 6, 5, '#356d53');
        rect(x, y + 3, 8, 3, '#518658');
        rect(x + 2, y + 1, 3, 2, '#9bb66a');
    }
}
