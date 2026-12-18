import "server-only"

import bwipjs from "bwip-js/node"

function options(code: string) {
  return {
    bcid: "code128",
    text: code,
    height: 14,
    // Scanners need clear space either side of the bars
    paddingwidth: 10,
    paddingheight: 4,
    backgroundcolor: "FFFFFF",
  }
}

export function barcodeSvg(code: string) {
  return bwipjs.toSVG(options(code))
}

export function barcodePng(code: string) {
  return bwipjs.toBuffer({ ...options(code), scale: 3 })
}
