const manifest = {"name":"EGPU Buddy"};
const API_VERSION = 2;
const internalAPIConnection = window.__DECKY_SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED_deckyLoaderAPIInit;
if (!internalAPIConnection) {
    throw new Error('[@decky/api]: Failed to connect to the loader as as the loader API was not initialized. This is likely a bug in Decky Loader.');
}
let api;
try {
    api = internalAPIConnection.connect(API_VERSION, manifest.name);
}
catch {
    api = internalAPIConnection.connect(1, manifest.name);
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version 1. Some features may not work.`);
}
if (api._version != API_VERSION) {
    console.warn(`[@decky/api] Requested API version ${API_VERSION} but the running loader only supports version ${api._version}. Some features may not work.`);
}
const callable = api.callable;
const routerHook = api.routerHook;
const toaster = api.toaster;
const openFilePicker = api.openFilePicker;
const useQuickAccessVisible = api.useQuickAccessVisible;
const definePlugin = (fn) => {
    return (...args) => {
        return fn(...args);
    };
};

var DefaultContext = {
  color: undefined,
  size: undefined,
  className: undefined,
  style: undefined,
  attr: undefined
};
var IconContext = SP_REACT.createContext && /*#__PURE__*/SP_REACT.createContext(DefaultContext);

var _excluded = ["attr", "size", "title"];
function _objectWithoutProperties(e, t) { if (null == e) return {}; var o, r, i = _objectWithoutPropertiesLoose(e, t); if (Object.getOwnPropertySymbols) { var n = Object.getOwnPropertySymbols(e); for (r = 0; r < n.length; r++) o = n[r], -1 === t.indexOf(o) && {}.propertyIsEnumerable.call(e, o) && (i[o] = e[o]); } return i; }
function _objectWithoutPropertiesLoose(r, e) { if (null == r) return {}; var t = {}; for (var n in r) if ({}.hasOwnProperty.call(r, n)) { if (-1 !== e.indexOf(n)) continue; t[n] = r[n]; } return t; }
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), true).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: true, configurable: true, writable: true }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == typeof i ? i : i + ""; }
function _toPrimitive(t, r) { if ("object" != typeof t || !t) return t; var e = t[Symbol.toPrimitive]; if (void 0 !== e) { var i = e.call(t, r); if ("object" != typeof i) return i; throw new TypeError("@@toPrimitive must return a primitive value."); } return ("string" === r ? String : Number)(t); }
function Tree2Element(tree) {
  return tree && tree.map((node, i) => /*#__PURE__*/SP_REACT.createElement(node.tag, _objectSpread({
    key: i
  }, node.attr), Tree2Element(node.child)));
}
function GenIcon(data) {
  return props => /*#__PURE__*/SP_REACT.createElement(IconBase, _extends({
    attr: _objectSpread({}, data.attr)
  }, props), Tree2Element(data.child));
}
function IconBase(props) {
  var elem = conf => {
    var {
        attr,
        size,
        title
      } = props,
      svgProps = _objectWithoutProperties(props, _excluded);
    var computedSize = size || conf.size || "1em";
    var className;
    if (conf.className) className = conf.className;
    if (props.className) className = (className ? className + " " : "") + props.className;
    return /*#__PURE__*/SP_REACT.createElement("svg", _extends({
      stroke: "currentColor",
      fill: "currentColor",
      strokeWidth: "0"
    }, conf.attr, attr, svgProps, {
      className: className,
      style: _objectSpread(_objectSpread({
        color: props.color || conf.color
      }, conf.style), props.style),
      height: computedSize,
      width: computedSize,
      xmlns: "http://www.w3.org/2000/svg"
    }), title && /*#__PURE__*/SP_REACT.createElement("title", null, title), props.children);
  };
  return IconContext !== undefined ? /*#__PURE__*/SP_REACT.createElement(IconContext.Consumer, null, conf => elem(conf)) : elem(DefaultContext);
}

// THIS FILE IS AUTO GENERATED
function FaPlug (props) {
  return GenIcon({"attr":{"viewBox":"0 0 384 512"},"child":[{"tag":"path","attr":{"d":"M320,32a32,32,0,0,0-64,0v96h64Zm48,128H16A16,16,0,0,0,0,176v32a16,16,0,0,0,16,16H32v32A160.07,160.07,0,0,0,160,412.8V512h64V412.8A160.07,160.07,0,0,0,352,256V224h16a16,16,0,0,0,16-16V176A16,16,0,0,0,368,160ZM128,32a32,32,0,0,0-64,0v96h64Z"},"child":[]}]})(props);
}function FaHome (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M280.37 148.26L96 300.11V464a16 16 0 0 0 16 16l112.06-.29a16 16 0 0 0 15.92-16V368a16 16 0 0 1 16-16h64a16 16 0 0 1 16 16v95.64a16 16 0 0 0 16 16.05L464 480a16 16 0 0 0 16-16V300L295.67 148.26a12.19 12.19 0 0 0-15.3 0zM571.6 251.47L488 182.56V44.05a12 12 0 0 0-12-12h-56a12 12 0 0 0-12 12v72.61L318.47 43a48 48 0 0 0-61 0L4.34 251.47a12 12 0 0 0-1.6 16.9l25.5 31A12 12 0 0 0 45.15 301l235.22-193.74a12.19 12.19 0 0 1 15.3 0L530.9 301a12 12 0 0 0 16.9-1.6l25.5-31a12 12 0 0 0-1.7-16.93z"},"child":[]}]})(props);
}function FaHandPointer (props) {
  return GenIcon({"attr":{"viewBox":"0 0 448 512"},"child":[{"tag":"path","attr":{"d":"M448 240v96c0 3.084-.356 6.159-1.063 9.162l-32 136C410.686 499.23 394.562 512 376 512H168a40.004 40.004 0 0 1-32.35-16.473l-127.997-176c-12.993-17.866-9.043-42.883 8.822-55.876 17.867-12.994 42.884-9.043 55.877 8.823L104 315.992V40c0-22.091 17.908-40 40-40s40 17.909 40 40v200h8v-40c0-22.091 17.908-40 40-40s40 17.909 40 40v40h8v-24c0-22.091 17.908-40 40-40s40 17.909 40 40v24h8c0-22.091 17.908-40 40-40s40 17.909 40 40zm-256 80h-8v96h8v-96zm88 0h-8v96h8v-96zm88 0h-8v96h8v-96z"},"child":[]}]})(props);
}function FaGamepad (props) {
  return GenIcon({"attr":{"viewBox":"0 0 640 512"},"child":[{"tag":"path","attr":{"d":"M480.07 96H160a160 160 0 1 0 114.24 272h91.52A160 160 0 1 0 480.07 96zM248 268a12 12 0 0 1-12 12h-52v52a12 12 0 0 1-12 12h-24a12 12 0 0 1-12-12v-52H84a12 12 0 0 1-12-12v-24a12 12 0 0 1 12-12h52v-52a12 12 0 0 1 12-12h24a12 12 0 0 1 12 12v52h52a12 12 0 0 1 12 12zm216 76a40 40 0 1 1 40-40 40 40 0 0 1-40 40zm64-96a40 40 0 1 1 40-40 40 40 0 0 1-40 40z"},"child":[]}]})(props);
}function FaDesktop (props) {
  return GenIcon({"attr":{"viewBox":"0 0 576 512"},"child":[{"tag":"path","attr":{"d":"M528 0H48C21.5 0 0 21.5 0 48v320c0 26.5 21.5 48 48 48h192l-16 48h-72c-13.3 0-24 10.7-24 24s10.7 24 24 24h272c13.3 0 24-10.7 24-24s-10.7-24-24-24h-72l-16-48h192c26.5 0 48-21.5 48-48V48c0-26.5-21.5-48-48-48zm-16 352H64V64h448v288z"},"child":[]}]})(props);
}function FaCog (props) {
  return GenIcon({"attr":{"viewBox":"0 0 512 512"},"child":[{"tag":"path","attr":{"d":"M487.4 315.7l-42.6-24.6c4.3-23.2 4.3-47 0-70.2l42.6-24.6c4.9-2.8 7.1-8.6 5.5-14-11.1-35.6-30-67.8-54.7-94.6-3.8-4.1-10-5.1-14.8-2.3L380.8 110c-17.9-15.4-38.5-27.3-60.8-35.1V25.8c0-5.6-3.9-10.5-9.4-11.7-36.7-8.2-74.3-7.8-109.2 0-5.5 1.2-9.4 6.1-9.4 11.7V75c-22.2 7.9-42.8 19.8-60.8 35.1L88.7 85.5c-4.9-2.8-11-1.9-14.8 2.3-24.7 26.7-43.6 58.9-54.7 94.6-1.7 5.4.6 11.2 5.5 14L67.3 221c-4.3 23.2-4.3 47 0 70.2l-42.6 24.6c-4.9 2.8-7.1 8.6-5.5 14 11.1 35.6 30 67.8 54.7 94.6 3.8 4.1 10 5.1 14.8 2.3l42.6-24.6c17.9 15.4 38.5 27.3 60.8 35.1v49.2c0 5.6 3.9 10.5 9.4 11.7 36.7 8.2 74.3 7.8 109.2 0 5.5-1.2 9.4-6.1 9.4-11.7v-49.2c22.2-7.9 42.8-19.8 60.8-35.1l42.6 24.6c4.9 2.8 11 1.9 14.8-2.3 24.7-26.7 43.6-58.9 54.7-94.6 1.5-5.5-.7-11.3-5.6-14.1zM256 336c-44.1 0-80-35.9-80-80s35.9-80 80-80 80 35.9 80 80-35.9 80-80 80z"},"child":[]}]})(props);
}

// THIS FILE IS AUTO GENERATED
function BsGpuCard (props) {
  return GenIcon({"attr":{"fill":"currentColor","viewBox":"0 0 16 16"},"child":[{"tag":"path","attr":{"d":"M4 8a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0m7.5-1.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3"},"child":[]},{"tag":"path","attr":{"d":"M0 1.5A.5.5 0 0 1 .5 1h1a.5.5 0 0 1 .5.5V4h13.5a.5.5 0 0 1 .5.5v7a.5.5 0 0 1-.5.5H2v2.5a.5.5 0 0 1-1 0V2H.5a.5.5 0 0 1-.5-.5m5.5 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M9 8a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0"},"child":[]},{"tag":"path","attr":{"d":"M3 12.5h3.5v1a.5.5 0 0 1-.5.5H3.5a.5.5 0 0 1-.5-.5zm4 1v-1h4v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5"},"child":[]}]})(props);
}

function getDefaultExportFromCjs (x) {
	return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
}

var qrcode$1 = {exports: {}};

(function (module, exports) {
	//---------------------------------------------------------------------
	//
	// QR Code Generator for JavaScript
	//
	// Copyright (c) 2009 Kazuhiko Arase
	//
	// URL: http://www.d-project.com/
	//
	// Licensed under the MIT license:
	//  http://www.opensource.org/licenses/mit-license.php
	//
	// The word 'QR Code' is registered trademark of
	// DENSO WAVE INCORPORATED
	//  http://www.denso-wave.com/qrcode/faqpatent-e.html
	//
	//---------------------------------------------------------------------

	var qrcode = function() {

	  //---------------------------------------------------------------------
	  // qrcode
	  //---------------------------------------------------------------------

	  /**
	   * qrcode
	   * @param typeNumber 1 to 40
	   * @param errorCorrectionLevel 'L','M','Q','H'
	   */
	  var qrcode = function(typeNumber, errorCorrectionLevel) {

	    var PAD0 = 0xEC;
	    var PAD1 = 0x11;

	    var _typeNumber = typeNumber;
	    var _errorCorrectionLevel = QRErrorCorrectionLevel[errorCorrectionLevel];
	    var _modules = null;
	    var _moduleCount = 0;
	    var _dataCache = null;
	    var _dataList = [];

	    var _this = {};

	    var makeImpl = function(test, maskPattern) {

	      _moduleCount = _typeNumber * 4 + 17;
	      _modules = function(moduleCount) {
	        var modules = new Array(moduleCount);
	        for (var row = 0; row < moduleCount; row += 1) {
	          modules[row] = new Array(moduleCount);
	          for (var col = 0; col < moduleCount; col += 1) {
	            modules[row][col] = null;
	          }
	        }
	        return modules;
	      }(_moduleCount);

	      setupPositionProbePattern(0, 0);
	      setupPositionProbePattern(_moduleCount - 7, 0);
	      setupPositionProbePattern(0, _moduleCount - 7);
	      setupPositionAdjustPattern();
	      setupTimingPattern();
	      setupTypeInfo(test, maskPattern);

	      if (_typeNumber >= 7) {
	        setupTypeNumber(test);
	      }

	      if (_dataCache == null) {
	        _dataCache = createData(_typeNumber, _errorCorrectionLevel, _dataList);
	      }

	      mapData(_dataCache, maskPattern);
	    };

	    var setupPositionProbePattern = function(row, col) {

	      for (var r = -1; r <= 7; r += 1) {

	        if (row + r <= -1 || _moduleCount <= row + r) continue;

	        for (var c = -1; c <= 7; c += 1) {

	          if (col + c <= -1 || _moduleCount <= col + c) continue;

	          if ( (0 <= r && r <= 6 && (c == 0 || c == 6) )
	              || (0 <= c && c <= 6 && (r == 0 || r == 6) )
	              || (2 <= r && r <= 4 && 2 <= c && c <= 4) ) {
	            _modules[row + r][col + c] = true;
	          } else {
	            _modules[row + r][col + c] = false;
	          }
	        }
	      }
	    };

	    var getBestMaskPattern = function() {

	      var minLostPoint = 0;
	      var pattern = 0;

	      for (var i = 0; i < 8; i += 1) {

	        makeImpl(true, i);

	        var lostPoint = QRUtil.getLostPoint(_this);

	        if (i == 0 || minLostPoint > lostPoint) {
	          minLostPoint = lostPoint;
	          pattern = i;
	        }
	      }

	      return pattern;
	    };

	    var setupTimingPattern = function() {

	      for (var r = 8; r < _moduleCount - 8; r += 1) {
	        if (_modules[r][6] != null) {
	          continue;
	        }
	        _modules[r][6] = (r % 2 == 0);
	      }

	      for (var c = 8; c < _moduleCount - 8; c += 1) {
	        if (_modules[6][c] != null) {
	          continue;
	        }
	        _modules[6][c] = (c % 2 == 0);
	      }
	    };

	    var setupPositionAdjustPattern = function() {

	      var pos = QRUtil.getPatternPosition(_typeNumber);

	      for (var i = 0; i < pos.length; i += 1) {

	        for (var j = 0; j < pos.length; j += 1) {

	          var row = pos[i];
	          var col = pos[j];

	          if (_modules[row][col] != null) {
	            continue;
	          }

	          for (var r = -2; r <= 2; r += 1) {

	            for (var c = -2; c <= 2; c += 1) {

	              if (r == -2 || r == 2 || c == -2 || c == 2
	                  || (r == 0 && c == 0) ) {
	                _modules[row + r][col + c] = true;
	              } else {
	                _modules[row + r][col + c] = false;
	              }
	            }
	          }
	        }
	      }
	    };

	    var setupTypeNumber = function(test) {

	      var bits = QRUtil.getBCHTypeNumber(_typeNumber);

	      for (var i = 0; i < 18; i += 1) {
	        var mod = (!test && ( (bits >> i) & 1) == 1);
	        _modules[Math.floor(i / 3)][i % 3 + _moduleCount - 8 - 3] = mod;
	      }

	      for (var i = 0; i < 18; i += 1) {
	        var mod = (!test && ( (bits >> i) & 1) == 1);
	        _modules[i % 3 + _moduleCount - 8 - 3][Math.floor(i / 3)] = mod;
	      }
	    };

	    var setupTypeInfo = function(test, maskPattern) {

	      var data = (_errorCorrectionLevel << 3) | maskPattern;
	      var bits = QRUtil.getBCHTypeInfo(data);

	      // vertical
	      for (var i = 0; i < 15; i += 1) {

	        var mod = (!test && ( (bits >> i) & 1) == 1);

	        if (i < 6) {
	          _modules[i][8] = mod;
	        } else if (i < 8) {
	          _modules[i + 1][8] = mod;
	        } else {
	          _modules[_moduleCount - 15 + i][8] = mod;
	        }
	      }

	      // horizontal
	      for (var i = 0; i < 15; i += 1) {

	        var mod = (!test && ( (bits >> i) & 1) == 1);

	        if (i < 8) {
	          _modules[8][_moduleCount - i - 1] = mod;
	        } else if (i < 9) {
	          _modules[8][15 - i - 1 + 1] = mod;
	        } else {
	          _modules[8][15 - i - 1] = mod;
	        }
	      }

	      // fixed module
	      _modules[_moduleCount - 8][8] = (!test);
	    };

	    var mapData = function(data, maskPattern) {

	      var inc = -1;
	      var row = _moduleCount - 1;
	      var bitIndex = 7;
	      var byteIndex = 0;
	      var maskFunc = QRUtil.getMaskFunction(maskPattern);

	      for (var col = _moduleCount - 1; col > 0; col -= 2) {

	        if (col == 6) col -= 1;

	        while (true) {

	          for (var c = 0; c < 2; c += 1) {

	            if (_modules[row][col - c] == null) {

	              var dark = false;

	              if (byteIndex < data.length) {
	                dark = ( ( (data[byteIndex] >>> bitIndex) & 1) == 1);
	              }

	              var mask = maskFunc(row, col - c);

	              if (mask) {
	                dark = !dark;
	              }

	              _modules[row][col - c] = dark;
	              bitIndex -= 1;

	              if (bitIndex == -1) {
	                byteIndex += 1;
	                bitIndex = 7;
	              }
	            }
	          }

	          row += inc;

	          if (row < 0 || _moduleCount <= row) {
	            row -= inc;
	            inc = -inc;
	            break;
	          }
	        }
	      }
	    };

	    var createBytes = function(buffer, rsBlocks) {

	      var offset = 0;

	      var maxDcCount = 0;
	      var maxEcCount = 0;

	      var dcdata = new Array(rsBlocks.length);
	      var ecdata = new Array(rsBlocks.length);

	      for (var r = 0; r < rsBlocks.length; r += 1) {

	        var dcCount = rsBlocks[r].dataCount;
	        var ecCount = rsBlocks[r].totalCount - dcCount;

	        maxDcCount = Math.max(maxDcCount, dcCount);
	        maxEcCount = Math.max(maxEcCount, ecCount);

	        dcdata[r] = new Array(dcCount);

	        for (var i = 0; i < dcdata[r].length; i += 1) {
	          dcdata[r][i] = 0xff & buffer.getBuffer()[i + offset];
	        }
	        offset += dcCount;

	        var rsPoly = QRUtil.getErrorCorrectPolynomial(ecCount);
	        var rawPoly = qrPolynomial(dcdata[r], rsPoly.getLength() - 1);

	        var modPoly = rawPoly.mod(rsPoly);
	        ecdata[r] = new Array(rsPoly.getLength() - 1);
	        for (var i = 0; i < ecdata[r].length; i += 1) {
	          var modIndex = i + modPoly.getLength() - ecdata[r].length;
	          ecdata[r][i] = (modIndex >= 0)? modPoly.getAt(modIndex) : 0;
	        }
	      }

	      var totalCodeCount = 0;
	      for (var i = 0; i < rsBlocks.length; i += 1) {
	        totalCodeCount += rsBlocks[i].totalCount;
	      }

	      var data = new Array(totalCodeCount);
	      var index = 0;

	      for (var i = 0; i < maxDcCount; i += 1) {
	        for (var r = 0; r < rsBlocks.length; r += 1) {
	          if (i < dcdata[r].length) {
	            data[index] = dcdata[r][i];
	            index += 1;
	          }
	        }
	      }

	      for (var i = 0; i < maxEcCount; i += 1) {
	        for (var r = 0; r < rsBlocks.length; r += 1) {
	          if (i < ecdata[r].length) {
	            data[index] = ecdata[r][i];
	            index += 1;
	          }
	        }
	      }

	      return data;
	    };

	    var createData = function(typeNumber, errorCorrectionLevel, dataList) {

	      var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, errorCorrectionLevel);

	      var buffer = qrBitBuffer();

	      for (var i = 0; i < dataList.length; i += 1) {
	        var data = dataList[i];
	        buffer.put(data.getMode(), 4);
	        buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
	        data.write(buffer);
	      }

	      // calc num max data.
	      var totalDataCount = 0;
	      for (var i = 0; i < rsBlocks.length; i += 1) {
	        totalDataCount += rsBlocks[i].dataCount;
	      }

	      if (buffer.getLengthInBits() > totalDataCount * 8) {
	        throw 'code length overflow. ('
	          + buffer.getLengthInBits()
	          + '>'
	          + totalDataCount * 8
	          + ')';
	      }

	      // end code
	      if (buffer.getLengthInBits() + 4 <= totalDataCount * 8) {
	        buffer.put(0, 4);
	      }

	      // padding
	      while (buffer.getLengthInBits() % 8 != 0) {
	        buffer.putBit(false);
	      }

	      // padding
	      while (true) {

	        if (buffer.getLengthInBits() >= totalDataCount * 8) {
	          break;
	        }
	        buffer.put(PAD0, 8);

	        if (buffer.getLengthInBits() >= totalDataCount * 8) {
	          break;
	        }
	        buffer.put(PAD1, 8);
	      }

	      return createBytes(buffer, rsBlocks);
	    };

	    _this.addData = function(data, mode) {

	      mode = mode || 'Byte';

	      var newData = null;

	      switch(mode) {
	      case 'Numeric' :
	        newData = qrNumber(data);
	        break;
	      case 'Alphanumeric' :
	        newData = qrAlphaNum(data);
	        break;
	      case 'Byte' :
	        newData = qr8BitByte(data);
	        break;
	      case 'Kanji' :
	        newData = qrKanji(data);
	        break;
	      default :
	        throw 'mode:' + mode;
	      }

	      _dataList.push(newData);
	      _dataCache = null;
	    };

	    _this.isDark = function(row, col) {
	      if (row < 0 || _moduleCount <= row || col < 0 || _moduleCount <= col) {
	        throw row + ',' + col;
	      }
	      return _modules[row][col];
	    };

	    _this.getModuleCount = function() {
	      return _moduleCount;
	    };

	    _this.make = function() {
	      if (_typeNumber < 1) {
	        var typeNumber = 1;

	        for (; typeNumber < 40; typeNumber++) {
	          var rsBlocks = QRRSBlock.getRSBlocks(typeNumber, _errorCorrectionLevel);
	          var buffer = qrBitBuffer();

	          for (var i = 0; i < _dataList.length; i++) {
	            var data = _dataList[i];
	            buffer.put(data.getMode(), 4);
	            buffer.put(data.getLength(), QRUtil.getLengthInBits(data.getMode(), typeNumber) );
	            data.write(buffer);
	          }

	          var totalDataCount = 0;
	          for (var i = 0; i < rsBlocks.length; i++) {
	            totalDataCount += rsBlocks[i].dataCount;
	          }

	          if (buffer.getLengthInBits() <= totalDataCount * 8) {
	            break;
	          }
	        }

	        _typeNumber = typeNumber;
	      }

	      makeImpl(false, getBestMaskPattern() );
	    };

	    _this.createTableTag = function(cellSize, margin) {

	      cellSize = cellSize || 2;
	      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

	      var qrHtml = '';

	      qrHtml += '<table style="';
	      qrHtml += ' border-width: 0px; border-style: none;';
	      qrHtml += ' border-collapse: collapse;';
	      qrHtml += ' padding: 0px; margin: ' + margin + 'px;';
	      qrHtml += '">';
	      qrHtml += '<tbody>';

	      for (var r = 0; r < _this.getModuleCount(); r += 1) {

	        qrHtml += '<tr>';

	        for (var c = 0; c < _this.getModuleCount(); c += 1) {
	          qrHtml += '<td style="';
	          qrHtml += ' border-width: 0px; border-style: none;';
	          qrHtml += ' border-collapse: collapse;';
	          qrHtml += ' padding: 0px; margin: 0px;';
	          qrHtml += ' width: ' + cellSize + 'px;';
	          qrHtml += ' height: ' + cellSize + 'px;';
	          qrHtml += ' background-color: ';
	          qrHtml += _this.isDark(r, c)? '#000000' : '#ffffff';
	          qrHtml += ';';
	          qrHtml += '"/>';
	        }

	        qrHtml += '</tr>';
	      }

	      qrHtml += '</tbody>';
	      qrHtml += '</table>';

	      return qrHtml;
	    };

	    _this.createSvgTag = function(cellSize, margin, alt, title) {

	      var opts = {};
	      if (typeof arguments[0] == 'object') {
	        // Called by options.
	        opts = arguments[0];
	        // overwrite cellSize and margin.
	        cellSize = opts.cellSize;
	        margin = opts.margin;
	        alt = opts.alt;
	        title = opts.title;
	      }

	      cellSize = cellSize || 2;
	      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

	      // Compose alt property surrogate
	      alt = (typeof alt === 'string') ? {text: alt} : alt || {};
	      alt.text = alt.text || null;
	      alt.id = (alt.text) ? alt.id || 'qrcode-description' : null;

	      // Compose title property surrogate
	      title = (typeof title === 'string') ? {text: title} : title || {};
	      title.text = title.text || null;
	      title.id = (title.text) ? title.id || 'qrcode-title' : null;

	      var size = _this.getModuleCount() * cellSize + margin * 2;
	      var c, mc, r, mr, qrSvg='', rect;

	      rect = 'l' + cellSize + ',0 0,' + cellSize +
	        ' -' + cellSize + ',0 0,-' + cellSize + 'z ';

	      qrSvg += '<svg version="1.1" xmlns="http://www.w3.org/2000/svg"';
	      qrSvg += !opts.scalable ? ' width="' + size + 'px" height="' + size + 'px"' : '';
	      qrSvg += ' viewBox="0 0 ' + size + ' ' + size + '" ';
	      qrSvg += ' preserveAspectRatio="xMinYMin meet"';
	      qrSvg += (title.text || alt.text) ? ' role="img" aria-labelledby="' +
	          escapeXml([title.id, alt.id].join(' ').trim() ) + '"' : '';
	      qrSvg += '>';
	      qrSvg += (title.text) ? '<title id="' + escapeXml(title.id) + '">' +
	          escapeXml(title.text) + '</title>' : '';
	      qrSvg += (alt.text) ? '<description id="' + escapeXml(alt.id) + '">' +
	          escapeXml(alt.text) + '</description>' : '';
	      qrSvg += '<rect width="100%" height="100%" fill="white" cx="0" cy="0"/>';
	      qrSvg += '<path d="';

	      for (r = 0; r < _this.getModuleCount(); r += 1) {
	        mr = r * cellSize + margin;
	        for (c = 0; c < _this.getModuleCount(); c += 1) {
	          if (_this.isDark(r, c) ) {
	            mc = c*cellSize+margin;
	            qrSvg += 'M' + mc + ',' + mr + rect;
	          }
	        }
	      }

	      qrSvg += '" stroke="transparent" fill="black"/>';
	      qrSvg += '</svg>';

	      return qrSvg;
	    };

	    _this.createDataURL = function(cellSize, margin) {

	      cellSize = cellSize || 2;
	      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

	      var size = _this.getModuleCount() * cellSize + margin * 2;
	      var min = margin;
	      var max = size - margin;

	      return createDataURL(size, size, function(x, y) {
	        if (min <= x && x < max && min <= y && y < max) {
	          var c = Math.floor( (x - min) / cellSize);
	          var r = Math.floor( (y - min) / cellSize);
	          return _this.isDark(r, c)? 0 : 1;
	        } else {
	          return 1;
	        }
	      } );
	    };

	    _this.createImgTag = function(cellSize, margin, alt) {

	      cellSize = cellSize || 2;
	      margin = (typeof margin == 'undefined')? cellSize * 4 : margin;

	      var size = _this.getModuleCount() * cellSize + margin * 2;

	      var img = '';
	      img += '<img';
	      img += '\u0020src="';
	      img += _this.createDataURL(cellSize, margin);
	      img += '"';
	      img += '\u0020width="';
	      img += size;
	      img += '"';
	      img += '\u0020height="';
	      img += size;
	      img += '"';
	      if (alt) {
	        img += '\u0020alt="';
	        img += escapeXml(alt);
	        img += '"';
	      }
	      img += '/>';

	      return img;
	    };

	    var escapeXml = function(s) {
	      var escaped = '';
	      for (var i = 0; i < s.length; i += 1) {
	        var c = s.charAt(i);
	        switch(c) {
	        case '<': escaped += '&lt;'; break;
	        case '>': escaped += '&gt;'; break;
	        case '&': escaped += '&amp;'; break;
	        case '"': escaped += '&quot;'; break;
	        default : escaped += c; break;
	        }
	      }
	      return escaped;
	    };

	    var _createHalfASCII = function(margin) {
	      var cellSize = 1;
	      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

	      var size = _this.getModuleCount() * cellSize + margin * 2;
	      var min = margin;
	      var max = size - margin;

	      var y, x, r1, r2, p;

	      var blocks = {
	        '██': '█',
	        '█ ': '▀',
	        ' █': '▄',
	        '  ': ' '
	      };

	      var blocksLastLineNoMargin = {
	        '██': '▀',
	        '█ ': '▀',
	        ' █': ' ',
	        '  ': ' '
	      };

	      var ascii = '';
	      for (y = 0; y < size; y += 2) {
	        r1 = Math.floor((y - min) / cellSize);
	        r2 = Math.floor((y + 1 - min) / cellSize);
	        for (x = 0; x < size; x += 1) {
	          p = '█';

	          if (min <= x && x < max && min <= y && y < max && _this.isDark(r1, Math.floor((x - min) / cellSize))) {
	            p = ' ';
	          }

	          if (min <= x && x < max && min <= y+1 && y+1 < max && _this.isDark(r2, Math.floor((x - min) / cellSize))) {
	            p += ' ';
	          }
	          else {
	            p += '█';
	          }

	          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
	          ascii += (margin < 1 && y+1 >= max) ? blocksLastLineNoMargin[p] : blocks[p];
	        }

	        ascii += '\n';
	      }

	      if (size % 2 && margin > 0) {
	        return ascii.substring(0, ascii.length - size - 1) + Array(size+1).join('▀');
	      }

	      return ascii.substring(0, ascii.length-1);
	    };

	    _this.createASCII = function(cellSize, margin) {
	      cellSize = cellSize || 1;

	      if (cellSize < 2) {
	        return _createHalfASCII(margin);
	      }

	      cellSize -= 1;
	      margin = (typeof margin == 'undefined')? cellSize * 2 : margin;

	      var size = _this.getModuleCount() * cellSize + margin * 2;
	      var min = margin;
	      var max = size - margin;

	      var y, x, r, p;

	      var white = Array(cellSize+1).join('██');
	      var black = Array(cellSize+1).join('  ');

	      var ascii = '';
	      var line = '';
	      for (y = 0; y < size; y += 1) {
	        r = Math.floor( (y - min) / cellSize);
	        line = '';
	        for (x = 0; x < size; x += 1) {
	          p = 1;

	          if (min <= x && x < max && min <= y && y < max && _this.isDark(r, Math.floor((x - min) / cellSize))) {
	            p = 0;
	          }

	          // Output 2 characters per pixel, to create full square. 1 character per pixels gives only half width of square.
	          line += p ? white : black;
	        }

	        for (r = 0; r < cellSize; r += 1) {
	          ascii += line + '\n';
	        }
	      }

	      return ascii.substring(0, ascii.length-1);
	    };

	    _this.renderTo2dContext = function(context, cellSize) {
	      cellSize = cellSize || 2;
	      var length = _this.getModuleCount();
	      for (var row = 0; row < length; row++) {
	        for (var col = 0; col < length; col++) {
	          context.fillStyle = _this.isDark(row, col) ? 'black' : 'white';
	          context.fillRect(row * cellSize, col * cellSize, cellSize, cellSize);
	        }
	      }
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // qrcode.stringToBytes
	  //---------------------------------------------------------------------

	  qrcode.stringToBytesFuncs = {
	    'default' : function(s) {
	      var bytes = [];
	      for (var i = 0; i < s.length; i += 1) {
	        var c = s.charCodeAt(i);
	        bytes.push(c & 0xff);
	      }
	      return bytes;
	    }
	  };

	  qrcode.stringToBytes = qrcode.stringToBytesFuncs['default'];

	  //---------------------------------------------------------------------
	  // qrcode.createStringToBytes
	  //---------------------------------------------------------------------

	  /**
	   * @param unicodeData base64 string of byte array.
	   * [16bit Unicode],[16bit Bytes], ...
	   * @param numChars
	   */
	  qrcode.createStringToBytes = function(unicodeData, numChars) {

	    // create conversion map.

	    var unicodeMap = function() {

	      var bin = base64DecodeInputStream(unicodeData);
	      var read = function() {
	        var b = bin.read();
	        if (b == -1) throw 'eof';
	        return b;
	      };

	      var count = 0;
	      var unicodeMap = {};
	      while (true) {
	        var b0 = bin.read();
	        if (b0 == -1) break;
	        var b1 = read();
	        var b2 = read();
	        var b3 = read();
	        var k = String.fromCharCode( (b0 << 8) | b1);
	        var v = (b2 << 8) | b3;
	        unicodeMap[k] = v;
	        count += 1;
	      }
	      if (count != numChars) {
	        throw count + ' != ' + numChars;
	      }

	      return unicodeMap;
	    }();

	    var unknownChar = '?'.charCodeAt(0);

	    return function(s) {
	      var bytes = [];
	      for (var i = 0; i < s.length; i += 1) {
	        var c = s.charCodeAt(i);
	        if (c < 128) {
	          bytes.push(c);
	        } else {
	          var b = unicodeMap[s.charAt(i)];
	          if (typeof b == 'number') {
	            if ( (b & 0xff) == b) {
	              // 1byte
	              bytes.push(b);
	            } else {
	              // 2bytes
	              bytes.push(b >>> 8);
	              bytes.push(b & 0xff);
	            }
	          } else {
	            bytes.push(unknownChar);
	          }
	        }
	      }
	      return bytes;
	    };
	  };

	  //---------------------------------------------------------------------
	  // QRMode
	  //---------------------------------------------------------------------

	  var QRMode = {
	    MODE_NUMBER :    1 << 0,
	    MODE_ALPHA_NUM : 1 << 1,
	    MODE_8BIT_BYTE : 1 << 2,
	    MODE_KANJI :     1 << 3
	  };

	  //---------------------------------------------------------------------
	  // QRErrorCorrectionLevel
	  //---------------------------------------------------------------------

	  var QRErrorCorrectionLevel = {
	    L : 1,
	    M : 0,
	    Q : 3,
	    H : 2
	  };

	  //---------------------------------------------------------------------
	  // QRMaskPattern
	  //---------------------------------------------------------------------

	  var QRMaskPattern = {
	    PATTERN000 : 0,
	    PATTERN001 : 1,
	    PATTERN010 : 2,
	    PATTERN011 : 3,
	    PATTERN100 : 4,
	    PATTERN101 : 5,
	    PATTERN110 : 6,
	    PATTERN111 : 7
	  };

	  //---------------------------------------------------------------------
	  // QRUtil
	  //---------------------------------------------------------------------

	  var QRUtil = function() {

	    var PATTERN_POSITION_TABLE = [
	      [],
	      [6, 18],
	      [6, 22],
	      [6, 26],
	      [6, 30],
	      [6, 34],
	      [6, 22, 38],
	      [6, 24, 42],
	      [6, 26, 46],
	      [6, 28, 50],
	      [6, 30, 54],
	      [6, 32, 58],
	      [6, 34, 62],
	      [6, 26, 46, 66],
	      [6, 26, 48, 70],
	      [6, 26, 50, 74],
	      [6, 30, 54, 78],
	      [6, 30, 56, 82],
	      [6, 30, 58, 86],
	      [6, 34, 62, 90],
	      [6, 28, 50, 72, 94],
	      [6, 26, 50, 74, 98],
	      [6, 30, 54, 78, 102],
	      [6, 28, 54, 80, 106],
	      [6, 32, 58, 84, 110],
	      [6, 30, 58, 86, 114],
	      [6, 34, 62, 90, 118],
	      [6, 26, 50, 74, 98, 122],
	      [6, 30, 54, 78, 102, 126],
	      [6, 26, 52, 78, 104, 130],
	      [6, 30, 56, 82, 108, 134],
	      [6, 34, 60, 86, 112, 138],
	      [6, 30, 58, 86, 114, 142],
	      [6, 34, 62, 90, 118, 146],
	      [6, 30, 54, 78, 102, 126, 150],
	      [6, 24, 50, 76, 102, 128, 154],
	      [6, 28, 54, 80, 106, 132, 158],
	      [6, 32, 58, 84, 110, 136, 162],
	      [6, 26, 54, 82, 110, 138, 166],
	      [6, 30, 58, 86, 114, 142, 170]
	    ];
	    var G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | (1 << 0);
	    var G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | (1 << 0);
	    var G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);

	    var _this = {};

	    var getBCHDigit = function(data) {
	      var digit = 0;
	      while (data != 0) {
	        digit += 1;
	        data >>>= 1;
	      }
	      return digit;
	    };

	    _this.getBCHTypeInfo = function(data) {
	      var d = data << 10;
	      while (getBCHDigit(d) - getBCHDigit(G15) >= 0) {
	        d ^= (G15 << (getBCHDigit(d) - getBCHDigit(G15) ) );
	      }
	      return ( (data << 10) | d) ^ G15_MASK;
	    };

	    _this.getBCHTypeNumber = function(data) {
	      var d = data << 12;
	      while (getBCHDigit(d) - getBCHDigit(G18) >= 0) {
	        d ^= (G18 << (getBCHDigit(d) - getBCHDigit(G18) ) );
	      }
	      return (data << 12) | d;
	    };

	    _this.getPatternPosition = function(typeNumber) {
	      return PATTERN_POSITION_TABLE[typeNumber - 1];
	    };

	    _this.getMaskFunction = function(maskPattern) {

	      switch (maskPattern) {

	      case QRMaskPattern.PATTERN000 :
	        return function(i, j) { return (i + j) % 2 == 0; };
	      case QRMaskPattern.PATTERN001 :
	        return function(i, j) { return i % 2 == 0; };
	      case QRMaskPattern.PATTERN010 :
	        return function(i, j) { return j % 3 == 0; };
	      case QRMaskPattern.PATTERN011 :
	        return function(i, j) { return (i + j) % 3 == 0; };
	      case QRMaskPattern.PATTERN100 :
	        return function(i, j) { return (Math.floor(i / 2) + Math.floor(j / 3) ) % 2 == 0; };
	      case QRMaskPattern.PATTERN101 :
	        return function(i, j) { return (i * j) % 2 + (i * j) % 3 == 0; };
	      case QRMaskPattern.PATTERN110 :
	        return function(i, j) { return ( (i * j) % 2 + (i * j) % 3) % 2 == 0; };
	      case QRMaskPattern.PATTERN111 :
	        return function(i, j) { return ( (i * j) % 3 + (i + j) % 2) % 2 == 0; };

	      default :
	        throw 'bad maskPattern:' + maskPattern;
	      }
	    };

	    _this.getErrorCorrectPolynomial = function(errorCorrectLength) {
	      var a = qrPolynomial([1], 0);
	      for (var i = 0; i < errorCorrectLength; i += 1) {
	        a = a.multiply(qrPolynomial([1, QRMath.gexp(i)], 0) );
	      }
	      return a;
	    };

	    _this.getLengthInBits = function(mode, type) {

	      if (1 <= type && type < 10) {

	        // 1 - 9

	        switch(mode) {
	        case QRMode.MODE_NUMBER    : return 10;
	        case QRMode.MODE_ALPHA_NUM : return 9;
	        case QRMode.MODE_8BIT_BYTE : return 8;
	        case QRMode.MODE_KANJI     : return 8;
	        default :
	          throw 'mode:' + mode;
	        }

	      } else if (type < 27) {

	        // 10 - 26

	        switch(mode) {
	        case QRMode.MODE_NUMBER    : return 12;
	        case QRMode.MODE_ALPHA_NUM : return 11;
	        case QRMode.MODE_8BIT_BYTE : return 16;
	        case QRMode.MODE_KANJI     : return 10;
	        default :
	          throw 'mode:' + mode;
	        }

	      } else if (type < 41) {

	        // 27 - 40

	        switch(mode) {
	        case QRMode.MODE_NUMBER    : return 14;
	        case QRMode.MODE_ALPHA_NUM : return 13;
	        case QRMode.MODE_8BIT_BYTE : return 16;
	        case QRMode.MODE_KANJI     : return 12;
	        default :
	          throw 'mode:' + mode;
	        }

	      } else {
	        throw 'type:' + type;
	      }
	    };

	    _this.getLostPoint = function(qrcode) {

	      var moduleCount = qrcode.getModuleCount();

	      var lostPoint = 0;

	      // LEVEL1

	      for (var row = 0; row < moduleCount; row += 1) {
	        for (var col = 0; col < moduleCount; col += 1) {

	          var sameCount = 0;
	          var dark = qrcode.isDark(row, col);

	          for (var r = -1; r <= 1; r += 1) {

	            if (row + r < 0 || moduleCount <= row + r) {
	              continue;
	            }

	            for (var c = -1; c <= 1; c += 1) {

	              if (col + c < 0 || moduleCount <= col + c) {
	                continue;
	              }

	              if (r == 0 && c == 0) {
	                continue;
	              }

	              if (dark == qrcode.isDark(row + r, col + c) ) {
	                sameCount += 1;
	              }
	            }
	          }

	          if (sameCount > 5) {
	            lostPoint += (3 + sameCount - 5);
	          }
	        }
	      }
	      // LEVEL2

	      for (var row = 0; row < moduleCount - 1; row += 1) {
	        for (var col = 0; col < moduleCount - 1; col += 1) {
	          var count = 0;
	          if (qrcode.isDark(row, col) ) count += 1;
	          if (qrcode.isDark(row + 1, col) ) count += 1;
	          if (qrcode.isDark(row, col + 1) ) count += 1;
	          if (qrcode.isDark(row + 1, col + 1) ) count += 1;
	          if (count == 0 || count == 4) {
	            lostPoint += 3;
	          }
	        }
	      }

	      // LEVEL3

	      for (var row = 0; row < moduleCount; row += 1) {
	        for (var col = 0; col < moduleCount - 6; col += 1) {
	          if (qrcode.isDark(row, col)
	              && !qrcode.isDark(row, col + 1)
	              &&  qrcode.isDark(row, col + 2)
	              &&  qrcode.isDark(row, col + 3)
	              &&  qrcode.isDark(row, col + 4)
	              && !qrcode.isDark(row, col + 5)
	              &&  qrcode.isDark(row, col + 6) ) {
	            lostPoint += 40;
	          }
	        }
	      }

	      for (var col = 0; col < moduleCount; col += 1) {
	        for (var row = 0; row < moduleCount - 6; row += 1) {
	          if (qrcode.isDark(row, col)
	              && !qrcode.isDark(row + 1, col)
	              &&  qrcode.isDark(row + 2, col)
	              &&  qrcode.isDark(row + 3, col)
	              &&  qrcode.isDark(row + 4, col)
	              && !qrcode.isDark(row + 5, col)
	              &&  qrcode.isDark(row + 6, col) ) {
	            lostPoint += 40;
	          }
	        }
	      }

	      // LEVEL4

	      var darkCount = 0;

	      for (var col = 0; col < moduleCount; col += 1) {
	        for (var row = 0; row < moduleCount; row += 1) {
	          if (qrcode.isDark(row, col) ) {
	            darkCount += 1;
	          }
	        }
	      }

	      var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
	      lostPoint += ratio * 10;

	      return lostPoint;
	    };

	    return _this;
	  }();

	  //---------------------------------------------------------------------
	  // QRMath
	  //---------------------------------------------------------------------

	  var QRMath = function() {

	    var EXP_TABLE = new Array(256);
	    var LOG_TABLE = new Array(256);

	    // initialize tables
	    for (var i = 0; i < 8; i += 1) {
	      EXP_TABLE[i] = 1 << i;
	    }
	    for (var i = 8; i < 256; i += 1) {
	      EXP_TABLE[i] = EXP_TABLE[i - 4]
	        ^ EXP_TABLE[i - 5]
	        ^ EXP_TABLE[i - 6]
	        ^ EXP_TABLE[i - 8];
	    }
	    for (var i = 0; i < 255; i += 1) {
	      LOG_TABLE[EXP_TABLE[i] ] = i;
	    }

	    var _this = {};

	    _this.glog = function(n) {

	      if (n < 1) {
	        throw 'glog(' + n + ')';
	      }

	      return LOG_TABLE[n];
	    };

	    _this.gexp = function(n) {

	      while (n < 0) {
	        n += 255;
	      }

	      while (n >= 256) {
	        n -= 255;
	      }

	      return EXP_TABLE[n];
	    };

	    return _this;
	  }();

	  //---------------------------------------------------------------------
	  // qrPolynomial
	  //---------------------------------------------------------------------

	  function qrPolynomial(num, shift) {

	    if (typeof num.length == 'undefined') {
	      throw num.length + '/' + shift;
	    }

	    var _num = function() {
	      var offset = 0;
	      while (offset < num.length && num[offset] == 0) {
	        offset += 1;
	      }
	      var _num = new Array(num.length - offset + shift);
	      for (var i = 0; i < num.length - offset; i += 1) {
	        _num[i] = num[i + offset];
	      }
	      return _num;
	    }();

	    var _this = {};

	    _this.getAt = function(index) {
	      return _num[index];
	    };

	    _this.getLength = function() {
	      return _num.length;
	    };

	    _this.multiply = function(e) {

	      var num = new Array(_this.getLength() + e.getLength() - 1);

	      for (var i = 0; i < _this.getLength(); i += 1) {
	        for (var j = 0; j < e.getLength(); j += 1) {
	          num[i + j] ^= QRMath.gexp(QRMath.glog(_this.getAt(i) ) + QRMath.glog(e.getAt(j) ) );
	        }
	      }

	      return qrPolynomial(num, 0);
	    };

	    _this.mod = function(e) {

	      if (_this.getLength() - e.getLength() < 0) {
	        return _this;
	      }

	      var ratio = QRMath.glog(_this.getAt(0) ) - QRMath.glog(e.getAt(0) );

	      var num = new Array(_this.getLength() );
	      for (var i = 0; i < _this.getLength(); i += 1) {
	        num[i] = _this.getAt(i);
	      }

	      for (var i = 0; i < e.getLength(); i += 1) {
	        num[i] ^= QRMath.gexp(QRMath.glog(e.getAt(i) ) + ratio);
	      }

	      // recursive call
	      return qrPolynomial(num, 0).mod(e);
	    };

	    return _this;
	  }
	  //---------------------------------------------------------------------
	  // QRRSBlock
	  //---------------------------------------------------------------------

	  var QRRSBlock = function() {

	    var RS_BLOCK_TABLE = [

	      // L
	      // M
	      // Q
	      // H

	      // 1
	      [1, 26, 19],
	      [1, 26, 16],
	      [1, 26, 13],
	      [1, 26, 9],

	      // 2
	      [1, 44, 34],
	      [1, 44, 28],
	      [1, 44, 22],
	      [1, 44, 16],

	      // 3
	      [1, 70, 55],
	      [1, 70, 44],
	      [2, 35, 17],
	      [2, 35, 13],

	      // 4
	      [1, 100, 80],
	      [2, 50, 32],
	      [2, 50, 24],
	      [4, 25, 9],

	      // 5
	      [1, 134, 108],
	      [2, 67, 43],
	      [2, 33, 15, 2, 34, 16],
	      [2, 33, 11, 2, 34, 12],

	      // 6
	      [2, 86, 68],
	      [4, 43, 27],
	      [4, 43, 19],
	      [4, 43, 15],

	      // 7
	      [2, 98, 78],
	      [4, 49, 31],
	      [2, 32, 14, 4, 33, 15],
	      [4, 39, 13, 1, 40, 14],

	      // 8
	      [2, 121, 97],
	      [2, 60, 38, 2, 61, 39],
	      [4, 40, 18, 2, 41, 19],
	      [4, 40, 14, 2, 41, 15],

	      // 9
	      [2, 146, 116],
	      [3, 58, 36, 2, 59, 37],
	      [4, 36, 16, 4, 37, 17],
	      [4, 36, 12, 4, 37, 13],

	      // 10
	      [2, 86, 68, 2, 87, 69],
	      [4, 69, 43, 1, 70, 44],
	      [6, 43, 19, 2, 44, 20],
	      [6, 43, 15, 2, 44, 16],

	      // 11
	      [4, 101, 81],
	      [1, 80, 50, 4, 81, 51],
	      [4, 50, 22, 4, 51, 23],
	      [3, 36, 12, 8, 37, 13],

	      // 12
	      [2, 116, 92, 2, 117, 93],
	      [6, 58, 36, 2, 59, 37],
	      [4, 46, 20, 6, 47, 21],
	      [7, 42, 14, 4, 43, 15],

	      // 13
	      [4, 133, 107],
	      [8, 59, 37, 1, 60, 38],
	      [8, 44, 20, 4, 45, 21],
	      [12, 33, 11, 4, 34, 12],

	      // 14
	      [3, 145, 115, 1, 146, 116],
	      [4, 64, 40, 5, 65, 41],
	      [11, 36, 16, 5, 37, 17],
	      [11, 36, 12, 5, 37, 13],

	      // 15
	      [5, 109, 87, 1, 110, 88],
	      [5, 65, 41, 5, 66, 42],
	      [5, 54, 24, 7, 55, 25],
	      [11, 36, 12, 7, 37, 13],

	      // 16
	      [5, 122, 98, 1, 123, 99],
	      [7, 73, 45, 3, 74, 46],
	      [15, 43, 19, 2, 44, 20],
	      [3, 45, 15, 13, 46, 16],

	      // 17
	      [1, 135, 107, 5, 136, 108],
	      [10, 74, 46, 1, 75, 47],
	      [1, 50, 22, 15, 51, 23],
	      [2, 42, 14, 17, 43, 15],

	      // 18
	      [5, 150, 120, 1, 151, 121],
	      [9, 69, 43, 4, 70, 44],
	      [17, 50, 22, 1, 51, 23],
	      [2, 42, 14, 19, 43, 15],

	      // 19
	      [3, 141, 113, 4, 142, 114],
	      [3, 70, 44, 11, 71, 45],
	      [17, 47, 21, 4, 48, 22],
	      [9, 39, 13, 16, 40, 14],

	      // 20
	      [3, 135, 107, 5, 136, 108],
	      [3, 67, 41, 13, 68, 42],
	      [15, 54, 24, 5, 55, 25],
	      [15, 43, 15, 10, 44, 16],

	      // 21
	      [4, 144, 116, 4, 145, 117],
	      [17, 68, 42],
	      [17, 50, 22, 6, 51, 23],
	      [19, 46, 16, 6, 47, 17],

	      // 22
	      [2, 139, 111, 7, 140, 112],
	      [17, 74, 46],
	      [7, 54, 24, 16, 55, 25],
	      [34, 37, 13],

	      // 23
	      [4, 151, 121, 5, 152, 122],
	      [4, 75, 47, 14, 76, 48],
	      [11, 54, 24, 14, 55, 25],
	      [16, 45, 15, 14, 46, 16],

	      // 24
	      [6, 147, 117, 4, 148, 118],
	      [6, 73, 45, 14, 74, 46],
	      [11, 54, 24, 16, 55, 25],
	      [30, 46, 16, 2, 47, 17],

	      // 25
	      [8, 132, 106, 4, 133, 107],
	      [8, 75, 47, 13, 76, 48],
	      [7, 54, 24, 22, 55, 25],
	      [22, 45, 15, 13, 46, 16],

	      // 26
	      [10, 142, 114, 2, 143, 115],
	      [19, 74, 46, 4, 75, 47],
	      [28, 50, 22, 6, 51, 23],
	      [33, 46, 16, 4, 47, 17],

	      // 27
	      [8, 152, 122, 4, 153, 123],
	      [22, 73, 45, 3, 74, 46],
	      [8, 53, 23, 26, 54, 24],
	      [12, 45, 15, 28, 46, 16],

	      // 28
	      [3, 147, 117, 10, 148, 118],
	      [3, 73, 45, 23, 74, 46],
	      [4, 54, 24, 31, 55, 25],
	      [11, 45, 15, 31, 46, 16],

	      // 29
	      [7, 146, 116, 7, 147, 117],
	      [21, 73, 45, 7, 74, 46],
	      [1, 53, 23, 37, 54, 24],
	      [19, 45, 15, 26, 46, 16],

	      // 30
	      [5, 145, 115, 10, 146, 116],
	      [19, 75, 47, 10, 76, 48],
	      [15, 54, 24, 25, 55, 25],
	      [23, 45, 15, 25, 46, 16],

	      // 31
	      [13, 145, 115, 3, 146, 116],
	      [2, 74, 46, 29, 75, 47],
	      [42, 54, 24, 1, 55, 25],
	      [23, 45, 15, 28, 46, 16],

	      // 32
	      [17, 145, 115],
	      [10, 74, 46, 23, 75, 47],
	      [10, 54, 24, 35, 55, 25],
	      [19, 45, 15, 35, 46, 16],

	      // 33
	      [17, 145, 115, 1, 146, 116],
	      [14, 74, 46, 21, 75, 47],
	      [29, 54, 24, 19, 55, 25],
	      [11, 45, 15, 46, 46, 16],

	      // 34
	      [13, 145, 115, 6, 146, 116],
	      [14, 74, 46, 23, 75, 47],
	      [44, 54, 24, 7, 55, 25],
	      [59, 46, 16, 1, 47, 17],

	      // 35
	      [12, 151, 121, 7, 152, 122],
	      [12, 75, 47, 26, 76, 48],
	      [39, 54, 24, 14, 55, 25],
	      [22, 45, 15, 41, 46, 16],

	      // 36
	      [6, 151, 121, 14, 152, 122],
	      [6, 75, 47, 34, 76, 48],
	      [46, 54, 24, 10, 55, 25],
	      [2, 45, 15, 64, 46, 16],

	      // 37
	      [17, 152, 122, 4, 153, 123],
	      [29, 74, 46, 14, 75, 47],
	      [49, 54, 24, 10, 55, 25],
	      [24, 45, 15, 46, 46, 16],

	      // 38
	      [4, 152, 122, 18, 153, 123],
	      [13, 74, 46, 32, 75, 47],
	      [48, 54, 24, 14, 55, 25],
	      [42, 45, 15, 32, 46, 16],

	      // 39
	      [20, 147, 117, 4, 148, 118],
	      [40, 75, 47, 7, 76, 48],
	      [43, 54, 24, 22, 55, 25],
	      [10, 45, 15, 67, 46, 16],

	      // 40
	      [19, 148, 118, 6, 149, 119],
	      [18, 75, 47, 31, 76, 48],
	      [34, 54, 24, 34, 55, 25],
	      [20, 45, 15, 61, 46, 16]
	    ];

	    var qrRSBlock = function(totalCount, dataCount) {
	      var _this = {};
	      _this.totalCount = totalCount;
	      _this.dataCount = dataCount;
	      return _this;
	    };

	    var _this = {};

	    var getRsBlockTable = function(typeNumber, errorCorrectionLevel) {

	      switch(errorCorrectionLevel) {
	      case QRErrorCorrectionLevel.L :
	        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 0];
	      case QRErrorCorrectionLevel.M :
	        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 1];
	      case QRErrorCorrectionLevel.Q :
	        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 2];
	      case QRErrorCorrectionLevel.H :
	        return RS_BLOCK_TABLE[(typeNumber - 1) * 4 + 3];
	      default :
	        return undefined;
	      }
	    };

	    _this.getRSBlocks = function(typeNumber, errorCorrectionLevel) {

	      var rsBlock = getRsBlockTable(typeNumber, errorCorrectionLevel);

	      if (typeof rsBlock == 'undefined') {
	        throw 'bad rs block @ typeNumber:' + typeNumber +
	            '/errorCorrectionLevel:' + errorCorrectionLevel;
	      }

	      var length = rsBlock.length / 3;

	      var list = [];

	      for (var i = 0; i < length; i += 1) {

	        var count = rsBlock[i * 3 + 0];
	        var totalCount = rsBlock[i * 3 + 1];
	        var dataCount = rsBlock[i * 3 + 2];

	        for (var j = 0; j < count; j += 1) {
	          list.push(qrRSBlock(totalCount, dataCount) );
	        }
	      }

	      return list;
	    };

	    return _this;
	  }();

	  //---------------------------------------------------------------------
	  // qrBitBuffer
	  //---------------------------------------------------------------------

	  var qrBitBuffer = function() {

	    var _buffer = [];
	    var _length = 0;

	    var _this = {};

	    _this.getBuffer = function() {
	      return _buffer;
	    };

	    _this.getAt = function(index) {
	      var bufIndex = Math.floor(index / 8);
	      return ( (_buffer[bufIndex] >>> (7 - index % 8) ) & 1) == 1;
	    };

	    _this.put = function(num, length) {
	      for (var i = 0; i < length; i += 1) {
	        _this.putBit( ( (num >>> (length - i - 1) ) & 1) == 1);
	      }
	    };

	    _this.getLengthInBits = function() {
	      return _length;
	    };

	    _this.putBit = function(bit) {

	      var bufIndex = Math.floor(_length / 8);
	      if (_buffer.length <= bufIndex) {
	        _buffer.push(0);
	      }

	      if (bit) {
	        _buffer[bufIndex] |= (0x80 >>> (_length % 8) );
	      }

	      _length += 1;
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // qrNumber
	  //---------------------------------------------------------------------

	  var qrNumber = function(data) {

	    var _mode = QRMode.MODE_NUMBER;
	    var _data = data;

	    var _this = {};

	    _this.getMode = function() {
	      return _mode;
	    };

	    _this.getLength = function(buffer) {
	      return _data.length;
	    };

	    _this.write = function(buffer) {

	      var data = _data;

	      var i = 0;

	      while (i + 2 < data.length) {
	        buffer.put(strToNum(data.substring(i, i + 3) ), 10);
	        i += 3;
	      }

	      if (i < data.length) {
	        if (data.length - i == 1) {
	          buffer.put(strToNum(data.substring(i, i + 1) ), 4);
	        } else if (data.length - i == 2) {
	          buffer.put(strToNum(data.substring(i, i + 2) ), 7);
	        }
	      }
	    };

	    var strToNum = function(s) {
	      var num = 0;
	      for (var i = 0; i < s.length; i += 1) {
	        num = num * 10 + chatToNum(s.charAt(i) );
	      }
	      return num;
	    };

	    var chatToNum = function(c) {
	      if ('0' <= c && c <= '9') {
	        return c.charCodeAt(0) - '0'.charCodeAt(0);
	      }
	      throw 'illegal char :' + c;
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // qrAlphaNum
	  //---------------------------------------------------------------------

	  var qrAlphaNum = function(data) {

	    var _mode = QRMode.MODE_ALPHA_NUM;
	    var _data = data;

	    var _this = {};

	    _this.getMode = function() {
	      return _mode;
	    };

	    _this.getLength = function(buffer) {
	      return _data.length;
	    };

	    _this.write = function(buffer) {

	      var s = _data;

	      var i = 0;

	      while (i + 1 < s.length) {
	        buffer.put(
	          getCode(s.charAt(i) ) * 45 +
	          getCode(s.charAt(i + 1) ), 11);
	        i += 2;
	      }

	      if (i < s.length) {
	        buffer.put(getCode(s.charAt(i) ), 6);
	      }
	    };

	    var getCode = function(c) {

	      if ('0' <= c && c <= '9') {
	        return c.charCodeAt(0) - '0'.charCodeAt(0);
	      } else if ('A' <= c && c <= 'Z') {
	        return c.charCodeAt(0) - 'A'.charCodeAt(0) + 10;
	      } else {
	        switch (c) {
	        case ' ' : return 36;
	        case '$' : return 37;
	        case '%' : return 38;
	        case '*' : return 39;
	        case '+' : return 40;
	        case '-' : return 41;
	        case '.' : return 42;
	        case '/' : return 43;
	        case ':' : return 44;
	        default :
	          throw 'illegal char :' + c;
	        }
	      }
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // qr8BitByte
	  //---------------------------------------------------------------------

	  var qr8BitByte = function(data) {

	    var _mode = QRMode.MODE_8BIT_BYTE;
	    var _bytes = qrcode.stringToBytes(data);

	    var _this = {};

	    _this.getMode = function() {
	      return _mode;
	    };

	    _this.getLength = function(buffer) {
	      return _bytes.length;
	    };

	    _this.write = function(buffer) {
	      for (var i = 0; i < _bytes.length; i += 1) {
	        buffer.put(_bytes[i], 8);
	      }
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // qrKanji
	  //---------------------------------------------------------------------

	  var qrKanji = function(data) {

	    var _mode = QRMode.MODE_KANJI;

	    var stringToBytes = qrcode.stringToBytesFuncs['SJIS'];
	    if (!stringToBytes) {
	      throw 'sjis not supported.';
	    }
	    !function(c, code) {
	      // self test for sjis support.
	      var test = stringToBytes(c);
	      if (test.length != 2 || ( (test[0] << 8) | test[1]) != code) {
	        throw 'sjis not supported.';
	      }
	    }('\u53cb', 0x9746);

	    var _bytes = stringToBytes(data);

	    var _this = {};

	    _this.getMode = function() {
	      return _mode;
	    };

	    _this.getLength = function(buffer) {
	      return ~~(_bytes.length / 2);
	    };

	    _this.write = function(buffer) {

	      var data = _bytes;

	      var i = 0;

	      while (i + 1 < data.length) {

	        var c = ( (0xff & data[i]) << 8) | (0xff & data[i + 1]);

	        if (0x8140 <= c && c <= 0x9FFC) {
	          c -= 0x8140;
	        } else if (0xE040 <= c && c <= 0xEBBF) {
	          c -= 0xC140;
	        } else {
	          throw 'illegal char at ' + (i + 1) + '/' + c;
	        }

	        c = ( (c >>> 8) & 0xff) * 0xC0 + (c & 0xff);

	        buffer.put(c, 13);

	        i += 2;
	      }

	      if (i < data.length) {
	        throw 'illegal char at ' + (i + 1);
	      }
	    };

	    return _this;
	  };

	  //=====================================================================
	  // GIF Support etc.
	  //

	  //---------------------------------------------------------------------
	  // byteArrayOutputStream
	  //---------------------------------------------------------------------

	  var byteArrayOutputStream = function() {

	    var _bytes = [];

	    var _this = {};

	    _this.writeByte = function(b) {
	      _bytes.push(b & 0xff);
	    };

	    _this.writeShort = function(i) {
	      _this.writeByte(i);
	      _this.writeByte(i >>> 8);
	    };

	    _this.writeBytes = function(b, off, len) {
	      off = off || 0;
	      len = len || b.length;
	      for (var i = 0; i < len; i += 1) {
	        _this.writeByte(b[i + off]);
	      }
	    };

	    _this.writeString = function(s) {
	      for (var i = 0; i < s.length; i += 1) {
	        _this.writeByte(s.charCodeAt(i) );
	      }
	    };

	    _this.toByteArray = function() {
	      return _bytes;
	    };

	    _this.toString = function() {
	      var s = '';
	      s += '[';
	      for (var i = 0; i < _bytes.length; i += 1) {
	        if (i > 0) {
	          s += ',';
	        }
	        s += _bytes[i];
	      }
	      s += ']';
	      return s;
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // base64EncodeOutputStream
	  //---------------------------------------------------------------------

	  var base64EncodeOutputStream = function() {

	    var _buffer = 0;
	    var _buflen = 0;
	    var _length = 0;
	    var _base64 = '';

	    var _this = {};

	    var writeEncoded = function(b) {
	      _base64 += String.fromCharCode(encode(b & 0x3f) );
	    };

	    var encode = function(n) {
	      if (n < 0) ; else if (n < 26) {
	        return 0x41 + n;
	      } else if (n < 52) {
	        return 0x61 + (n - 26);
	      } else if (n < 62) {
	        return 0x30 + (n - 52);
	      } else if (n == 62) {
	        return 0x2b;
	      } else if (n == 63) {
	        return 0x2f;
	      }
	      throw 'n:' + n;
	    };

	    _this.writeByte = function(n) {

	      _buffer = (_buffer << 8) | (n & 0xff);
	      _buflen += 8;
	      _length += 1;

	      while (_buflen >= 6) {
	        writeEncoded(_buffer >>> (_buflen - 6) );
	        _buflen -= 6;
	      }
	    };

	    _this.flush = function() {

	      if (_buflen > 0) {
	        writeEncoded(_buffer << (6 - _buflen) );
	        _buffer = 0;
	        _buflen = 0;
	      }

	      if (_length % 3 != 0) {
	        // padding
	        var padlen = 3 - _length % 3;
	        for (var i = 0; i < padlen; i += 1) {
	          _base64 += '=';
	        }
	      }
	    };

	    _this.toString = function() {
	      return _base64;
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // base64DecodeInputStream
	  //---------------------------------------------------------------------

	  var base64DecodeInputStream = function(str) {

	    var _str = str;
	    var _pos = 0;
	    var _buffer = 0;
	    var _buflen = 0;

	    var _this = {};

	    _this.read = function() {

	      while (_buflen < 8) {

	        if (_pos >= _str.length) {
	          if (_buflen == 0) {
	            return -1;
	          }
	          throw 'unexpected end of file./' + _buflen;
	        }

	        var c = _str.charAt(_pos);
	        _pos += 1;

	        if (c == '=') {
	          _buflen = 0;
	          return -1;
	        } else if (c.match(/^\s$/) ) {
	          // ignore if whitespace.
	          continue;
	        }

	        _buffer = (_buffer << 6) | decode(c.charCodeAt(0) );
	        _buflen += 6;
	      }

	      var n = (_buffer >>> (_buflen - 8) ) & 0xff;
	      _buflen -= 8;
	      return n;
	    };

	    var decode = function(c) {
	      if (0x41 <= c && c <= 0x5a) {
	        return c - 0x41;
	      } else if (0x61 <= c && c <= 0x7a) {
	        return c - 0x61 + 26;
	      } else if (0x30 <= c && c <= 0x39) {
	        return c - 0x30 + 52;
	      } else if (c == 0x2b) {
	        return 62;
	      } else if (c == 0x2f) {
	        return 63;
	      } else {
	        throw 'c:' + c;
	      }
	    };

	    return _this;
	  };

	  //---------------------------------------------------------------------
	  // gifImage (B/W)
	  //---------------------------------------------------------------------

	  var gifImage = function(width, height) {

	    var _width = width;
	    var _height = height;
	    var _data = new Array(width * height);

	    var _this = {};

	    _this.setPixel = function(x, y, pixel) {
	      _data[y * _width + x] = pixel;
	    };

	    _this.write = function(out) {

	      //---------------------------------
	      // GIF Signature

	      out.writeString('GIF87a');

	      //---------------------------------
	      // Screen Descriptor

	      out.writeShort(_width);
	      out.writeShort(_height);

	      out.writeByte(0x80); // 2bit
	      out.writeByte(0);
	      out.writeByte(0);

	      //---------------------------------
	      // Global Color Map

	      // black
	      out.writeByte(0x00);
	      out.writeByte(0x00);
	      out.writeByte(0x00);

	      // white
	      out.writeByte(0xff);
	      out.writeByte(0xff);
	      out.writeByte(0xff);

	      //---------------------------------
	      // Image Descriptor

	      out.writeString(',');
	      out.writeShort(0);
	      out.writeShort(0);
	      out.writeShort(_width);
	      out.writeShort(_height);
	      out.writeByte(0);

	      //---------------------------------
	      // Local Color Map

	      //---------------------------------
	      // Raster Data

	      var lzwMinCodeSize = 2;
	      var raster = getLZWRaster(lzwMinCodeSize);

	      out.writeByte(lzwMinCodeSize);

	      var offset = 0;

	      while (raster.length - offset > 255) {
	        out.writeByte(255);
	        out.writeBytes(raster, offset, 255);
	        offset += 255;
	      }

	      out.writeByte(raster.length - offset);
	      out.writeBytes(raster, offset, raster.length - offset);
	      out.writeByte(0x00);

	      //---------------------------------
	      // GIF Terminator
	      out.writeString(';');
	    };

	    var bitOutputStream = function(out) {

	      var _out = out;
	      var _bitLength = 0;
	      var _bitBuffer = 0;

	      var _this = {};

	      _this.write = function(data, length) {

	        if ( (data >>> length) != 0) {
	          throw 'length over';
	        }

	        while (_bitLength + length >= 8) {
	          _out.writeByte(0xff & ( (data << _bitLength) | _bitBuffer) );
	          length -= (8 - _bitLength);
	          data >>>= (8 - _bitLength);
	          _bitBuffer = 0;
	          _bitLength = 0;
	        }

	        _bitBuffer = (data << _bitLength) | _bitBuffer;
	        _bitLength = _bitLength + length;
	      };

	      _this.flush = function() {
	        if (_bitLength > 0) {
	          _out.writeByte(_bitBuffer);
	        }
	      };

	      return _this;
	    };

	    var getLZWRaster = function(lzwMinCodeSize) {

	      var clearCode = 1 << lzwMinCodeSize;
	      var endCode = (1 << lzwMinCodeSize) + 1;
	      var bitLength = lzwMinCodeSize + 1;

	      // Setup LZWTable
	      var table = lzwTable();

	      for (var i = 0; i < clearCode; i += 1) {
	        table.add(String.fromCharCode(i) );
	      }
	      table.add(String.fromCharCode(clearCode) );
	      table.add(String.fromCharCode(endCode) );

	      var byteOut = byteArrayOutputStream();
	      var bitOut = bitOutputStream(byteOut);

	      // clear code
	      bitOut.write(clearCode, bitLength);

	      var dataIndex = 0;

	      var s = String.fromCharCode(_data[dataIndex]);
	      dataIndex += 1;

	      while (dataIndex < _data.length) {

	        var c = String.fromCharCode(_data[dataIndex]);
	        dataIndex += 1;

	        if (table.contains(s + c) ) {

	          s = s + c;

	        } else {

	          bitOut.write(table.indexOf(s), bitLength);

	          if (table.size() < 0xfff) {

	            if (table.size() == (1 << bitLength) ) {
	              bitLength += 1;
	            }

	            table.add(s + c);
	          }

	          s = c;
	        }
	      }

	      bitOut.write(table.indexOf(s), bitLength);

	      // end code
	      bitOut.write(endCode, bitLength);

	      bitOut.flush();

	      return byteOut.toByteArray();
	    };

	    var lzwTable = function() {

	      var _map = {};
	      var _size = 0;

	      var _this = {};

	      _this.add = function(key) {
	        if (_this.contains(key) ) {
	          throw 'dup key:' + key;
	        }
	        _map[key] = _size;
	        _size += 1;
	      };

	      _this.size = function() {
	        return _size;
	      };

	      _this.indexOf = function(key) {
	        return _map[key];
	      };

	      _this.contains = function(key) {
	        return typeof _map[key] != 'undefined';
	      };

	      return _this;
	    };

	    return _this;
	  };

	  var createDataURL = function(width, height, getPixel) {
	    var gif = gifImage(width, height);
	    for (var y = 0; y < height; y += 1) {
	      for (var x = 0; x < width; x += 1) {
	        gif.setPixel(x, y, getPixel(x, y) );
	      }
	    }

	    var b = byteArrayOutputStream();
	    gif.write(b);

	    var base64 = base64EncodeOutputStream();
	    var bytes = b.toByteArray();
	    for (var i = 0; i < bytes.length; i += 1) {
	      base64.writeByte(bytes[i]);
	    }
	    base64.flush();

	    return 'data:image/gif;base64,' + base64;
	  };

	  //---------------------------------------------------------------------
	  // returns qrcode function.

	  return qrcode;
	}();

	// multibyte support
	!function() {

	  qrcode.stringToBytesFuncs['UTF-8'] = function(s) {
	    // http://stackoverflow.com/questions/18729405/how-to-convert-utf8-string-to-byte-array
	    function toUTF8Array(str) {
	      var utf8 = [];
	      for (var i=0; i < str.length; i++) {
	        var charcode = str.charCodeAt(i);
	        if (charcode < 0x80) utf8.push(charcode);
	        else if (charcode < 0x800) {
	          utf8.push(0xc0 | (charcode >> 6),
	              0x80 | (charcode & 0x3f));
	        }
	        else if (charcode < 0xd800 || charcode >= 0xe000) {
	          utf8.push(0xe0 | (charcode >> 12),
	              0x80 | ((charcode>>6) & 0x3f),
	              0x80 | (charcode & 0x3f));
	        }
	        // surrogate pair
	        else {
	          i++;
	          // UTF-16 encodes 0x10000-0x10FFFF by
	          // subtracting 0x10000 and splitting the
	          // 20 bits of 0x0-0xFFFFF into two halves
	          charcode = 0x10000 + (((charcode & 0x3ff)<<10)
	            | (str.charCodeAt(i) & 0x3ff));
	          utf8.push(0xf0 | (charcode >>18),
	              0x80 | ((charcode>>12) & 0x3f),
	              0x80 | ((charcode>>6) & 0x3f),
	              0x80 | (charcode & 0x3f));
	        }
	      }
	      return utf8;
	    }
	    return toUTF8Array(s);
	  };

	}();

	(function (factory) {
	  {
	      module.exports = factory();
	  }
	}(function () {
	    return qrcode;
	})); 
} (qrcode$1));

var qrcodeExports = qrcode$1.exports;
var qrcode = /*@__PURE__*/getDefaultExportFromCjs(qrcodeExports);

const nvidiaOff = callable("nvidia_off");
const getNvGame = callable("get_nvidia_game_status");
const GS_LOOK = { active: ["#4caf50", "Active"], inactive: ["#f0b429", "Inactive"], overridden: ["#f0b429", "Inactive: the game's own setting"],
    default: ["#8b929a", "Default"], na: ["#8b929a", "Not used by this game"] };
const GameState = ({ st }) => {
    if (!st)
        return null;
    const [color, label] = GS_LOOK[st.state] ?? ["#8b929a", st.state];
    return (SP_JSX.jsxs("div", { style: { fontSize: "11px", marginTop: "4px", lineHeight: 1.35 }, children: [SP_JSX.jsxs("span", { style: { color, fontWeight: 600 }, children: ["\u25CF", " ", label] }), st.state !== "active" && st.state !== "default" ? SP_JSX.jsxs("span", { style: { opacity: 0.75 }, children: [" \u00B7 ", st.why] }) : null] }));
};
const confirmLive = callable("confirm_live_setting");
const getProton = callable("get_proton_status");
const installProton = callable("install_proton");
// VRR keep-or-revert: the revert itself is a timer outside the plugin (it fires even if this menu cannot be reached)
function KeepVrr({ closeModal, onDone }) {
    const [left, setLeft] = SP_REACT.useState(15);
    SP_REACT.useEffect(() => { const t = setInterval(() => setLeft((l) => { if (l <= 1) {
        clearInterval(t);
        onDone(false);
        closeModal?.();
        return 0;
    } return l - 1; }), 1000); return () => clearInterval(t); }, []);
    return SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Keep variable refresh rate?", strDescription: `If the screen flickers, goes black or stops responding, do nothing: it switches back by itself in ${left} s.`, strOKButtonText: "Keep", strCancelButtonText: "Switch back now", onOK: () => { onDone(true); closeModal?.(); }, onCancel: () => { onDone(false); closeModal?.(); }, closeModal: closeModal });
}
const getLive = callable("get_live_settings");
const setLive = callable("set_live_setting");
const getNvidia = callable("get_nvidia_settings");
const setNvidia = callable("set_nvidia_settings");
const applyNvidia = callable("apply_nvidia_settings");
// NVIDIA settings (experimental): the Windows control panel's global settings that Linux can do (same list as the desktop app)
const NV_ROWS = [
    { key: "low_latency", label: "Low latency mode", desc: "Frames queued ahead of the screen (DirectX 9-12 games). Ultra adds NVIDIA's latency pacing in DirectX 11 games.", opts: [["off", "Off (game decides)"], ["on", "On"], ["ultra", "Ultra"]] },
    { key: "power", label: "Power management mode", desc: "Instant. Prefer maximum performance holds the GPU clock up while a game runs and lets go when it closes. Not with a GPU clock limit or on an ASUS XG Mobile.", opts: [["adaptive", "Adaptive (driver)"], ["max", "Prefer maximum performance"]] },
    { key: "vsync", label: "Vertical sync", desc: "DirectX 9-12 and OpenGL games. Tearing in Game Mode also needs Steam's Allow tearing.", opts: [["app", "Use the program setting"], ["off", "Off"], ["on", "On"]] },
    { key: "fps_limit", label: "Max frame rate", desc: "DirectX 9-12 games. Steam's own frame limit works too; the lower one wins.", opts: [[0, "Off"], [30, "30"], [40, "40"], [45, "45"], [60, "60"], [72, "72"], [90, "90"], [120, "120"], [144, "144"], [165, "165"]] },
    { key: "aniso", label: "Anisotropic filtering", desc: "DirectX 9-11 and OpenGL games.", opts: [[0, "Program-controlled"], [2, "2x"], [4, "4x"], [8, "8x"], [16, "16x"]] },
    { key: "sharpen", label: "Image sharpening", desc: "The NVIDIA driver's own sharpening (Vulkan and OpenGL games).", opts: [[0, "Off"], [20, "Low"], [50, "Medium"], [80, "High"], [100, "Maximum"]] },
    { key: "shader_cache", label: "Shader cache size", desc: "Disk space for compiled shaders; larger means less stutter in big games (driver default 1 GB).", opts: [["default", "Driver default"], ["1", "1 GB"], ["5", "5 GB"], ["10", "10 GB"], ["unlimited", "Unlimited"]] },
    { key: "gl_threaded", label: "Threaded optimization", desc: "OpenGL games only.", opts: [["auto", "Auto"], ["on", "On"], ["off", "Off"]] },
];
const getAmd = callable("get_amd_settings");
const setAmd = callable("set_amd_settings");
const applyAmd = callable("apply_amd_settings");
const amdOff = callable("amd_off");
const setAmdCap = callable("set_amd_power_cap");
const getAmdGame = callable("get_amd_game_status");
const amdAfmf = callable("amd_afmf");
const amdFsr4 = callable("amd_fsr4");
const AMD_ROWS = [
    { key: "anti_lag", label: "Radeon Anti-Lag", desc: "On: one frame queued ahead of the screen (DirectX 9-11 games). Anti-Lag 2: also Mesa's open Anti-Lag 2, for games that have it built in (DirectX 12 with Proton 10, Experimental or GE-Proton; Vulkan).", opts: [["off", "Off (game decides)"], ["on", "On"], ["al2", "On + Anti-Lag 2"]] },
    { key: "fsr4", label: "FSR 4 upgrade", desc: "Games with FSR 3.1 get FSR 4 instead; pick FSR in the game's own settings. 4.1.2 and 4.1.2 Lite: one download from AMD here, then any Proton 10 or newer (Lite = the lighter INT8 model, faster on RX 7000 and older). GE-Proton's own: the version that GE-Proton build downloads by itself.", opts: [["off", "Off (game's own FSR)"], ["4.1.2", "FSR 4.1.2"], ["4.1.2-lite", "FSR 4.1.2 Lite"], ["latest", "GE-Proton's own FSR 4"]] },
    { key: "afmf", label: "Fluid Motion Frames (experimental)", desc: "Frame generation for 64-bit Vulkan and Proton games: doubles the frames shown (afmf-linux, open source; not AMD's own). Best with 60+ real FPS; adds a little latency.", opts: [["off", "Off"], ["auto", "On (auto)"], ["quality", "On (quality)"], ["performance", "On (performance)"]] },
    { key: "afmf_search", label: "Fluid Motion Frames search mode", desc: "High follows fast motion better, at a little more GPU cost.", opts: [["auto", "Auto"], ["standard", "Standard"], ["high", "High"]] },
    { key: "vsync", label: "Wait for vertical refresh", desc: "DirectX 9-12, Vulkan and OpenGL games. Tearing in Game Mode also needs Steam's Allow tearing.", opts: [["app", "Use the program setting"], ["off", "Always off"], ["on", "Always on"]] },
    { key: "aniso", label: "Anisotropic filtering", desc: "Every API: Vulkan, DirectX 9-12 and OpenGL games.", opts: [[0, "Program-controlled"], [2, "2x"], [4, "4x"], [8, "8x"], [16, "16x"]] },
    { key: "shader_cache", label: "Shader cache size", desc: "Disk space for compiled shaders; larger means less stutter in big games.", opts: [["default", "Driver default"], ["1", "1 GB"], ["5", "5 GB"], ["10", "10 GB"], ["unlimited", "Unlimited"]] },
    { key: "gl_threaded", label: "OpenGL threading", desc: "OpenGL games only.", opts: [["auto", "Auto"], ["on", "On"], ["off", "Off"]] },
];
const getStatus = callable("get_status");
const attach = callable("attach");
const safeDetach = callable("safe_detach");
const setPowerLimit = callable("set_power_limit");
const setCoreOffset = callable("set_core_offset");
const setClockLimit = callable("set_clock_limit");
const xgmFan = callable("xgm_fan");
const xgmLight = callable("xgm_light");
const xgmPower = callable("xgm_power");
const xgmSet = callable("xgm");
const getReleaseNotes = callable("get_release_notes");
// GitHub release notes, as written in RELEASE-NOTES.md: a title line, **Section** labels, "- " bullets, **bold**, [links](…)
const mdInline = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/`([^`]*)`/g, "$1").split(/(\*\*[^*]+\*\*)/)
    .map((p, i) => p.startsWith("**") && p.endsWith("**") ? SP_JSX.jsx("b", { children: p.slice(2, -2) }, i) : p);
const NotesBody = ({ body }) => (SP_JSX.jsx(SP_JSX.Fragment, { children: body.split("\n").map((l, i) => {
        const t = l.trim();
        if (!t)
            return null;
        if (/^[-*] /.test(t))
            return SP_JSX.jsxs("div", { style: { display: "flex", gap: "6px", margin: "3px 0" }, children: [SP_JSX.jsx("span", { children: "\u2022" }), SP_JSX.jsx("span", { children: mdInline(t.slice(2)) })] }, i);
        if (/^\*\*[^*]+\*\*/.test(t))
            return SP_JSX.jsx("div", { style: { marginTop: "8px", fontWeight: 700 }, children: mdInline(t) }, i);
        return SP_JSX.jsx("div", { style: { margin: "3px 0" }, children: mdInline(t) }, i);
    }) }));
// "What's new": loaded from GitHub when opened. Every version since the installed one, newest first, in a scrolling window
// like SteamOS's own update notes: the D-pad / stick steps through the versions and the window scrolls with them.
function NotesModal({ closeModal }) {
    const [n, setN] = SP_REACT.useState(null);
    SP_REACT.useEffect(() => { getReleaseNotes().then(setN).catch((e) => setN({ title: "Release notes", notes: [], error: `${e}` })); }, []);
    return (SP_JSX.jsxs(DFL.ModalRoot, { closeModal: closeModal, children: [SP_JSX.jsx("div", { style: { fontWeight: 700, fontSize: "18px", marginBottom: "4px" }, children: n?.title || "Release notes" }), n && n.notes.length > 1 && SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.7, marginBottom: "8px" }, children: [n.notes.length, " versions, newest first. Scroll for older ones."] }), SP_JSX.jsx(DFL.Focusable, { "flow-children": "column", style: { maxHeight: "60vh", overflowY: "auto", fontSize: "13px", lineHeight: 1.45, paddingRight: "8px" }, children: !n ? SP_JSX.jsx("div", { children: "Loading the release notes from GitHub\u2026" }) : n.error ? SP_JSX.jsx("div", { children: n.error }) : !n.notes.length ? SP_JSX.jsx("div", { children: "No release notes found." }) :
                    n.notes.map((r) => SP_JSX.jsxs(DFL.Focusable, { onActivate: () => { }, onFocus: (e) => e.currentTarget.scrollIntoView({ block: "nearest" }), style: { padding: "8px", marginBottom: "8px", borderRadius: "4px", background: "rgba(255,255,255,0.04)" }, children: [SP_JSX.jsxs("div", { style: { fontWeight: 700 }, children: [r.version, " ", SP_JSX.jsxs("span", { style: { fontWeight: 400, opacity: 0.7 }, children: ["\u00B7 ", r.date] })] }), SP_JSX.jsx(NotesBody, { body: r.body })] }, r.version)) })] }));
}
const getScreenModes = callable("get_screen_modes");
const setScreenMode = callable("set_screen_mode");
function ScreenSettingsModal({ closeModal, conn, label, game, apply }) {
    const [d, setD] = SP_REACT.useState(null);
    SP_REACT.useEffect(() => { getScreenModes(conn).then(setD).catch(() => setD({ modes: [], saved: "", preferred: false, current: false })); }, []);
    const done = (fn) => { closeModal?.(); apply(fn); };
    return (SP_JSX.jsxs(DFL.ModalRoot, { closeModal: closeModal, children: [SP_JSX.jsx("div", { style: { fontWeight: 700, fontSize: "18px", marginBottom: "8px" }, children: label }), !d ? SP_JSX.jsx("div", { children: "Reading the screen\u2026" }) : SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.DropdownItem, { label: "Resolution and refresh rate", disabled: game, selectedOption: d.saved, rgOptions: [{ data: "", label: "Automatic" }, ...(d.saved && !d.modes.includes(d.saved) ? [d.saved] : []).concat(d.modes).map((m) => ({ data: m, label: m.replace("@", " @ ") + " Hz" }))], onChange: (o) => { if (o.data !== d.saved)
                            done(() => setScreenMode(conn, o.data)); } }), SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8, margin: "4px 0 12px" }, children: game ? "Exit the game first." : d.current ? "Game Mode restarts on this screen with the new setting (dark for a few seconds)." : "Used the next time Game Mode or the desktop starts on this screen." }), SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: d.preferred || game, onClick: () => done(() => setGameScreen(conn)), children: d.preferred ? "This is the preferred screen" : "Make this the preferred screen" }), SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8, marginTop: "4px" }, children: "The preferred screen is used first in Game Mode and on the desktop. Choosing it moves Game Mode there now." })] })] }));
}
function ReleaseNotes({ label }) {
    return SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => DFL.showModal(SP_JSX.jsx(NotesModal, {})), children: label }) });
}
const xgmIntro = callable("xgm_intro"); // the XG Mobile intro animation (data URI, or "" once shown)
const xgmIntroDone = callable("xgm_intro_done"); // light-effect, brightness, offset
const XGM_COLORS = [["ff0000", "Red"], ["ff6000", "Orange"], ["ffd000", "Yellow"], ["00ff40", "Green"], ["00e0ff", "Cyan"], ["0040ff", "Blue"], ["a000ff", "Purple"], ["ffffff", "White"]];
const resetClocks = callable("reset_clocks");
const getSetup = callable("get_setup_status");
const getConflicts = callable("get_conflicts"); // other eGPU tools that change the same things
const removeConflicts = callable("remove_conflicts");
const acceptUntested = callable("accept_untested");
const installSystem = callable("install_system"); // vendor: "nvidia" | "amd" | "" (keep)
const uninstallSystem = callable("uninstall_system");
const rebootSystem = callable("reboot_system");
const restartGamemode = callable("restart_gamemode");
const getSteamUi = callable("get_steam_ui_fix");
const getHandheldArt = callable("get_handheld_art");
const getKeepAwake = callable("get_keep_awake");
const setKeepAwake = callable("set_keep_awake");
const pauseKeepAwake = callable("pause_keep_awake");
// Steam's own idle-sleep timers (client setting 24003 battery, 24004 plugged in; seconds, 0 = Never)
const steamSleep = (bat, ac) => {
    const v = (n) => { const o = []; do {
        let b = n & 0x7f;
        n >>>= 7;
        if (n)
            b |= 0x80;
        o.push(b);
    } while (n); return o; };
    const f = (id, n) => [...v(id << 3), ...v(n)];
    return window.SteamClient?.Settings?.SetSetting?.(btoa(String.fromCharCode(...f(24003, bat), ...f(24004, ac))));
};
const setSteamUi = callable("set_steam_ui_fix");
const getUpdate = callable("get_update_status");
const setAutoUpdate = callable("set_auto_update");
const checkUpdate = callable("check_update");
const drvMethods = (ps) => (ps ?? []).map((x) => `${/^\d{3}/.test(x.patch) ? x.patch.slice(0, 3) : "after"} ${x.method ?? (x.ok ? "ok" : "blocked")}`).join(" · ");
const nvLabCmd = callable("nv_lab_cmd");
const getNvLab = callable("get_nv_lab");
const setNvLab = callable("set_nv_lab");
const getVersions = callable("get_versions");
const installVersion = callable("install_version");
const updateDetached = callable("update_detached");
const pluginUpdateInfo = callable("plugin_update_info");
// Update through Decky's own installer, as its plugin store does: the plugin is swapped in place and Steam keeps running.
// (Restarting Decky, the old way and still the fallback, reloads Steam's whole interface.) Decky asks "Update?" itself,
// so EGPU Buddy does not ask first: one confirmation.
async function updateInPlace(version) {
    const be = window.DeckyBackend;
    const info = await pluginUpdateInfo(version);
    if (!info.url || !be?.call)
        return checkUpdate(true);
    try {
        await be.call("utilities/install_plugin", info.url, "EGPU Buddy", version, info.hash, 2);
    }
    catch {
        return checkUpdate(true);
    }
    return { ok: true, message: `Confirm in Decky's prompt: the plugin updates in place to ${version}, then its system files install (no restart).` };
}
const popNotice = callable("pop_notice");
const getTrial = callable("get_driver_trial");
const startTrial = callable("start_driver_trial");
const startGtx10 = callable("start_gtx10_driver");
const startBeta = callable("start_beta_driver");
const revertTrial = callable("revert_driver_trial");
const driverLabTrial = callable("driver_lab_trial");
// ROG Ally / XG Mobile: menu events in the plugin log (the backend writes them only there; a no-op everywhere else)
const uiEvent = callable("ui_event");
const ui = (t) => { uiEvent(t).catch(() => { }); };
const ackTrial = callable("ack_driver_trial");
const getScreens = callable("get_screens");
const wakeScreens = callable("wake_screens");
const getScreenOffer = callable("get_screen_offer");
const setGameScreen = callable("set_game_screen");
const getTvControl = callable("get_tv_control");
const getAddons = callable("get_addons");
const getModManiac = callable("get_mod_maniac");
const setModManiac = callable("set_mod_maniac");
const setAddon = callable("set_addon");
const getUsb4 = callable("get_usb4");
const makeReport = callable("make_report");
const shareReport = callable("share_report");
// a QR code as an SVG (scanned with a phone, it opens the GitHub issue form with the report summary filled in)
const qrSvg = (text) => { const q = qrcode(0, "L"); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 3, margin: 3, scalable: true }); };
const setTvControl = callable("set_tv_control");
const getTvRemote = callable("get_tv_remote");
const getVramPatch = callable("get_vram_patch");
const setVramPatch = callable("set_vram_patch");
const setTvOption = callable("set_tv_option");
const tvKey = callable("tv_key");
const rebuildDriver = callable("rebuild_driver");
const getTouchpad = callable("get_touchpad");
const setTouchpad = callable("set_touchpad");
const setTouchpadOption = callable("set_touchpad_option");
const getLegionPad = callable("get_legion_pad");
const setLegionPad = callable("set_legion_pad");
let tpSpeedT; // the slider saves (and restarts the touchpad) once it settles
const pairTv = callable("pair_tv");
const getGameRes = callable("get_game_res");
// Steam's own screen mode for the screen Game Mode is on: its native mode at the highest refresh rate. Native = the mode
// that moves the most pixels per second: a monitor also lists bigger modes it only downscales (a 5120x1440 ultrawide
// offers 3840x2160 at 60 Hz), so "most pixels" picked a mode the panel cannot show natively.
// Without a chosen mode Steam renders big external screens at 1920x1080 (XR glasses in ultrawide stayed 16:9). Steam's
// DisplayManager speaks protobuf; only the few fields needed are read and written (layout from Steam's own client code).
const pbFields = (buf) => {
    let i = 0;
    const out = [];
    const vi = () => { let r = 0, s = 0, b; do {
        b = buf[i++];
        r += (b & 0x7f) * 2 ** s;
        s += 7;
    } while (b & 0x80 && i < buf.length); return r; };
    while (i < buf.length) {
        const t = vi(), f = Math.floor(t / 8), w = t & 7;
        if (w === 0)
            out.push([f, vi()]);
        else if (w === 2) {
            const l = vi();
            out.push([f, buf.subarray(i, i + l)]);
            i += l;
        }
        else if (w === 5)
            i += 4;
        else if (w === 1)
            i += 8;
        else
            break;
    }
    return out;
};
const pbGet = (fs, n) => fs.filter(([f]) => f === n).map(([, v]) => v);
const modeTried = new Set(); // one attempt per screen and mode: Game Mode may run a requested mode as another one
const modeReached = new Set(); // screens seen on their best mode: a chosen mode other than that is the user's own pick
async function applyBestScreenModes() {
    const dm = window.SteamClient?.System?.DisplayManager;
    if (!dm?.GetState || !dm?.SetMode)
        return;
    const cfg = await getGameRes();
    if (!cfg.enabled || cfg.skip_mode)
        return;
    const r = await dm.GetState();
    if (!r?.reply)
        return;
    for (const raw of pbGet(pbFields(new Uint8Array(r.reply)), 1)) {
        const f = pbFields(raw), modes = pbGet(f, 11).map((m) => {
            const g = pbFields(m);
            const w = pbGet(g, 2)[0] ?? 0, h = pbGet(g, 3)[0] ?? 0, hz = pbGet(g, 4)[0] ?? 0;
            return { id: pbGet(g, 1)[0] ?? 0, key: `${w}x${h}@${hz}`, area: w * h, rate: w * h * hz, hz };
        });
        if (pbGet(f, 6)[0] || !pbGet(f, 5)[0] || !modes.length)
            continue; // the built-in screen is Steam's own business
        const best = modes.sort((a, b) => b.rate - a.rate || b.area - a.area)[0];
        // a mode set changes the display state, which calls this again: never ask twice (it looped when Game Mode ran the
        // requested mode as a slightly different one)
        const tried = `${new TextDecoder().decode(pbGet(f, 3)[0] ?? new Uint8Array())}|${best.key}`;
        if (pbGet(f, 7)[0] && pbGet(f, 10)[0] === best.id) {
            modeReached.add(tried);
            continue;
        } // already on it
        if (pbGet(f, 7)[0] && modeReached.has(tried))
            continue; // 1080p picked in Steam on a 4K TV went back to 4K after 2 s
        if (modeTried.has(tried))
            continue;
        modeTried.add(tried);
        const bytes = [];
        const wv = (v) => { while (v > 127) {
            bytes.push((v & 127) | 128);
            v = Math.floor(v / 128);
        } bytes.push(v); };
        wv(8);
        wv(pbGet(f, 1)[0] ?? 0);
        wv(16);
        wv(best.id);
        wv(24);
        wv(pbGet(f, 19)[0] ?? 0);
        await dm.SetMode(btoa(String.fromCharCode(...bytes)));
    }
}
const setGameRes = callable("set_game_res");
const gameResFor = callable("game_res_for");
const gameResSync = callable("game_res_sync");
// a screen plugged into the eGPU while Game Mode runs on another one: offer to move (one screen at a time)
const maybeOfferScreen = async () => {
    const o = await getScreenOffer();
    if (!o.connector)
        return;
    // XR glasses: their picture and what passthrough means; any other screen: the plain question as before
    const big = () => SP_JSX.jsx("div", { style: { display: "flex", justifyContent: "center", margin: "4px 0 14px" }, children: SP_JSX.jsx(Pic, { ...glassesPhoto(o.brand, o.name), width: 300 }) });
    const ask = o.game ? `Close the running game first, then use "Show Game Mode on ${o.name}" in EGPU Buddy.`
        : `Game Mode restarts on it (the screen goes dark for a few seconds). You can switch back from EGPU Buddy.`;
    DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `${o.name} connected`, strDescription: o.xr ? SP_JSX.jsxs("div", { children: [big(), SP_JSX.jsxs("div", { children: [SP_JSX.jsx("b", { children: "XR glasses passthrough." }), " Play your eGPU games in the glasses: the eGPU keeps rendering, the handheld sends the picture to the glasses (", modeText(o.detail ?? ""), ") and the sound moves to the glasses' speakers. No HDMI-to-USB-C adapter on the eGPU needed."] }), SP_JSX.jsx("div", { style: { opacity: 0.7, marginTop: "10px" }, children: ask })] })
            : o.game ? ask : `${o.detail}\n\nShow Game Mode on ${o.name}? ${ask}`, strOKButtonText: o.game ? "OK" : o.xr ? "Show in the glasses" : "Switch", strCancelButtonText: "Stay here", onOK: async () => {
            if (o.game)
                return;
            const r = await setGameScreen(o.connector);
            toaster.toast({ title: appName(), body: r.message });
        } }));
};
const ICONS = {
    display: `<svg viewBox="0 0 120 48" width="96" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="28" y="4" width="64" height="34" rx="3"/><path d="M52 44 H68 M60 38 V44"/></svg>`,
    handheld: `<svg viewBox="0 0 120 48" width="96" height="38" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><rect x="16" y="6" width="88" height="36" rx="9"/><rect x="34" y="11" width="52" height="26" rx="2"/><circle cx="25" cy="18" r="3"/><circle cx="95" cy="30" r="3"/></svg>`,
};
// front view used for every pair of XR glasses in the screen list (picture supplied by the project author)
const XR_FRONT = "data:image/webp;base64,UklGRqAZAABXRUJQVlA4WAoAAAAQAAAA7wAAbAAAQUxQSA4LAAARsMD+nyK31ax1d7YcMiQuOBwH/CBioeiFOYVwHCyHCnmWHZDKTMEHjoqhol1uAw9DZW4YrbqRUajz+fTfGcne/c9//rMqt4oIiJIk1W3mUIGxpdwu6GnnB8TvkoXjhELhSCTcFCHHcv42snYSQpGkpKTExEg4FEpwgupruEXaFVl9Rk6fuWh5/t0PbPzHUzv2vFJU9OqrL7+0Y/vmBzasvm725KHZHdsmOwElISm9U/bgibOXrt7w4MaC5/YUvfX2W2++WfTy7h3Pbt/04F15q5bOnDC0T1ZmeouwXUIt2nb60/AZ1+U9/HThgQ+PXSitaYjFQZHChVi06tuTn+x96oEV1wzumBLiK+YkZ/adsvyhZ9/96FRJVbQRpCKGhFh9den5Yx/tf7ng/tsXTxv2x47pyYzaw60zs4fPuCF/y4sHPjnzXU3MReS41ADPelJ6LY9Vnji4I29qdithOxI7jbpp897jpVGvbildw5BS+k1vqP7u1Ef7dm/Mz5k4MKsd3XAnuW3WoClLN2x9+eDxkuoGkEbeGktuSjda/J+NSwemOtZmdOb49a+fqgEDe00991sej1Zc/Hz/jsdyc8b17pCSmIDQalDO+oK3Pzlf2QD+QbQkT/dRqDjy8LgMGz1Zi575uo5tjKXkcRzqS08dfaMgb2qGh+w3KuLS3F5bE6zmk0cnZjhC8E0wp8PsHWfjSjEOrWS0oHm2/7t/EylF+BBafEuS9dV9eO/w1lytVsM3HYuZ9VidadB8eFP7m5rDqrQzM3iru2WvL7mC48DYZ/mbZTZ6JPNMqxgtxOyYG/iQKnb0jl4hwzPeiE1nwc5hmTlVqJ8nxHIIPs0zGM49dU1Hckekx5LCMtm8/wSf2HIh1skAAWYN1XBiz5rxPVIiDn4WSOkxeW3h+Ti9B6C5HzyaAhHxXCHuV0FZ12OI4cBL5dZdOFq0/eENt91w3ZLrlv/13q0vH7lYL5v3H0N8qwaCdUI8wEkgZrr0XX012ebNwVy1l+BM/A2OeIhIEJSRzZE2BHgKQDBYL5r5vgvwBmsBgxd3CPGgEQDsMweM9UpyLc0KN2YpNq92pzRL2cIMMDyAyOagpSR5OoPwZnSpEHkEgKkGuh0mxRfMgJegNGqvFuI2UwfZK9OcaU2m9QNTVY4W4npi8vzb8f8BhqTZcYOFLOknxIwGunEAAdgsyRt23GBxvKsQw6s5Zw+fNZoSnI26rn3UwVQhss5KLj95h8NvjAewZi4+UVEtVtniCBF5VgFhN+B2nZInOuuB4eAvffqMxDQRhE+p0hGiKXp/pKShRLb9BreAzxAzfTqAHyAs1bneG+Fe/7zQaPYM1AZgijcl0BPoDSoFlXtnhP13v91nb/24jrto5xHmBuo8nhiDpeAGmcaTe1YO0j29S5tXTCxgCuot5oSvUAEyriGYDkOAujxOe6SzJm5nR8eHWo8LNPmg8Y9RG5KkMZTs1GHi4/cup3gvMBHdelx/Nh7ZoLGTlieajzFoNgYQzzt51G+sXlReEYwL6gJioVYxUBxEMDYPHy4XvAqwHDlDVg8XxFjNqQEIB0WfHf7UAfzJeZRYRJebpY2pTzOoDKnge6lTS5pN4MMlAOjXqdIlOwZABG3xsj2BSvqHiiaZlAV4DcLcwPJCQLIADbL2+H9eerZg27aCnYWHLsYlAdAnAbQ2cBJfTP8C/ylFSt8riuKoxhI9aIagofHVyR1ahRMcx0kIJaZk33YOKUDDpdCsiBd5qY8gx3WNYOe2BMfvKlrwI4zckaKTOq2cvu8i+WM52Hp9MIVOn0tWLmY1s5rmA55KsX6Mw7sUXQ5ganS43GwSdFIOKkZz8fVMcdH6KcL11dVRum8ULXpJPJ5D4wJhEH9nATDnKOp1p0c9bv0MoafD19J0QY+NFFgal3qbcL1h1ri56PYwX3Vg+flTUF9cQSD0lEJkaLL0qcFaHkj3LQzvmDCwnGPv8SnDM0DU62Y9RXOBQ9Ga06ibJZ689aCZsT8sVZuFCSmHTF7i0nUAjuuB6kR8kaCQXawwXAwXUwOuDpeVxhxhFJtMcRF8lpA250LzKxqyOJtEi/16/HKwZGwiS3qbMa+B56wHgOLT6hXs7/AnqTFKvZlM0/qQDq1/uI2YBDQ3wwLqv63N6HlBAsNBWgP48K2ns8zVIDcIGtc2YGNIBdOAGKAbCiMeM/2l5NvKEBfR5tWvQzfuzWlphr1+Mn1svegWvak+DX5lOEY+xWYKw7iTAqLFv743Dw2uS/cGfX2qM3Vs9ypMG6ZCO7g+afpJbnyMkxd7mDK5nqvPI8O7HvWQRclFvRqhan0YudLBMtXgT16bEs9W9yab0uGE5AD8aNwhjKsWmSeozGzQC/OBDKvrWkPeKRCMHiaBCa6LOUESjDqir+omkMkuliTw6YoLR/DIpoNpNY5VptkD4qpWPpaG3iv/EH95Jf3g/C5yKUsoqAvghfme7MtMc/qXSq8o800TAcCLLru7DLTeFEM1uS4iwZ81+PVZgHAf6OhpeUAx3WmDq8eXAWoI3o7uaGfyg9zHq5Gm11YNBi0wJ54jGOJOCVyPCnFcHAAC6tjMVkZak8a/iH7JgEjQACTAFHmxJwej2L531wCoGZpZ5le8zlht5peKYh+SPx3z14WJHKQd1Txs4J9jROS3fzaX+7CiikCMB/Bq4vXjZsESD0vy0cJsAX0SGlRByJxBpVI7UNi6/nTYkcV/5GF0lY0Hhah8dPEjq/4izInsUjoIuwugAoEH9WKEh1b7lKWnwZ4pgBTcLfViEsvwVkpi0c4lD8BE43zBFCuB0VxiEoB44UXWTOD5z67dhIq2/7DWxztx0eOcZFuXLt4HUifzyB1R5poVlz/kY4KL0D8VF8A052TZcJN/XNTIxSrv5ywV8MstHyrYYtglybDfcKI2hkzAG30vIOOrw1Kn2p0kAlNx6z3WXQiukgc4rmujAqyvarRgjEHfyQBRf53gI7WIOL7eHv762QgnCY8T4FaJuSK3J5mhK33OKDKIcmBbigcK1uh0VIHWN2t9H3ShHBhNMllUiw8wIBisS/e+MdcRvDG2VPLW9DFRZ0Zqp5EwLOFHAZ9NXIMMFFRha8GMs6I2EJ9RJdMJe43xZ57VYDKVTPUezRbsEc6v9xWbf0Zdmk/x1HiFDP8GNC0gYDYS6pM+wkJE1pQr26jzVwsb0WE3aAfYs2XOg5d0/91fWAln2hfK9FNgKFceHiXsROrGqKLoZETVbbtC2IqeW8uVBFuo6r93tCY36fpTFn8VreDwzERhL0IjdpVJK5qliu6fHBEWI3tLqZ2GUo0frbhc2I2koQ98HvX+Ao+zR5a/NS/NstzQ0M1ngLtDKSh+JedyEYDImPzwodK4UiyypWpSW/q/OwclB0Ctk3VD4fkYRS1Q1craYy/f2DNRBCVS+i1+9N1jpVHX+3NLSZSqFNR/+8H2mwakBEZtUs+5T+w7Uw0asYAV6VUbry0+siN3bIewCFgkX9F78vKHdu395FRJdX1DHJB/yoNYtLr0wucHdj543eieKU7g1HYaOn/9U+99cqaksj4GHqXeH7jGG2rLi48ffmVb/oJRPVJCIrARatGu4x+Hjpsx94bb1uTm5q/Lu2PFdXOnDu+TldEiwFpFKLld5+xBE65dsnpN/oa77r5zXd6aVUuuGT2gZ2ZKWPxIDc3lqCN+3g4nIMn/0OI4zg/wUfgHten8SDkT/8AOkuM4P8CnHucHZU90rB5Xfoy9tKPJ+bG1ced7CwM7fvBqJ4D8PBMCVlA4IGwOAAAwQgCdASrwAG0APjEWiUOiISETWGYEIAMEsYbdjEAZAY4AWYBo6Tupfk72H/R/3D9fcgsbPtw/ofd38IvWT+iPYI/Xfpr+Zn9qv2597P8QPeH/fvUA/oH+A61X9r/Yf/YD02v3A+GX+0f9H9wvaVwenS3xB873zaYVza5vEFlwX3n9C6aD4Q1vSgB4q+kL6v9hf9dOtJ6KP7Om/n4BpekDGLXdaQ2OpvozdvxS1Ud7Hq25EN8ud/t4RZfAidmNUzEiVGmP2vRWUYoGdjYt6WFssR1NLvxYxcC4SB09TlSWHGc2+I8/stzLBX12H+O+MTpn7rhdtBJtGWOm09IRruRjS0fCx1JITaiVvfKT9GsVuXR2shcuT1DFpNvRmeklWrWQkgof9pMJmcwJfIWcgRaAGLVgv9zt50zkvO7bKnhOJayL071ry1g7mJFho2emIxjrme/1IFx9GwBl0/oZ0p81WNEgrfEbVoU7QRT1k7a3zxQkz9vAGnEWY/9yzbyD5XHS+pucPFnH0b5VbEvmTIFJfucaV5TRoVEJCkSLwq19VdanFhmsFUoa/3gG5gsBQ2Zu2OBI0lhi2nr0x6nU/Yn/5sOr8PKQzmGMkiaGuZyQ0HVaTmT4yaoDuvXAl5J8L4/7NN79I1IGEY9p/N4dud8zten1KsphkTdOMRvnrTMylUzp0MqOqLWmQh4VnyZFnb2HCErhLKvmgdqAAP7q0f33/+/13/9pd+s8rQ+VSSn1MZ+xittFEhtBp5MfID0XfVyy8+//P3I8y+Ka/1EHzuj6uxOd7Y9Aw+nHnzxNJ6UFu5lep6TpAZv/s9qnyssCA5babAFQMQB5rVNgkFMvSo7AklFt1aEhGxPL4IO9tf5vyrV1go+57daxzum5YaquywL5qGcIOGlh7GztVfAgnU/6PdPwyPbpQd2onQgp22T1LPqyb0QMTwnFRW96kbK4E+v2xqlNO9eE1ACK/0jc92LcYnVqLQSHaeNtHRa8gUY9HdgVm4c8+aafL0z1ufxl7ojNupWlKh6v+/iLl4c+I4uiJkpRTrNizmH9CHFjI7gqmUHKCA7fiXmbC1hC7CdW7Xkabtp+/W0i47KIMPmS1lppjJdaMYhszBpZ53bx9x9LmCm+6/OspyDpl3Lm4Ft0ytxnzGSAiBgOcEd1axQZdT+2jLXMewuF8u/O+m6FY4F9Djmv9CaIa80XazF1nxCWN3Uxe8bBho4e5ee9zhLJhmXZf8VU35jv52LzcKsIs0BS+zO/Bjz6ABo5u88m4qBLusdXrC4GeBrG0VPRGnaYdMRJXP1TV8G81CNYEa1daeh9ly9/j/0uX/Bjii4uR6pxgPnI4ep4+6dTaw+hKtar/wJoUo2pvwCizIRu0pt7SL0Lfy8IQRhJOdxTuzhge3Pvd7gr4mVUboVrMdp+qaaBja0XsdFpYV8M5mMhObPP6k9o2j1s8HU6hxvfk5hEBVGim3ONm6AKeTbk7QIt9ExHzTkCY8VW5s5KbfzEnDqG0zoD2B05sdwgdQj5L6iwPHXNDhgBxpDQLfcPQbgHyBd8FtJyWG6Bo7vvxEsFnBnE0u1rlqyzAfWcPH4cbcxc3Oy9k1/xYBNqwXQ6qW7XMFIe7V+n7KPxH8WqGoZ1uc3h8nVimiiVoBWmttl04df8qVH23hk8kc7mqvORcjuXl0dM3858NdSdomARhN/84LVniXpulZgwCca+dV3TW3/bXv0TYirE78y7vOeyy7SymNbPS4UZNxyjk83rb2iDyiEQREvtmTQQzlyT9rDeyJMEHMUMJmfFbpwvugwo/vN+EqtNe9S0ACpeyab91QY+eCk7Lo5Pd5Qq31HE7QXbqcrzEUzNxZt+soxvTFCyGYRvWCamfcfKiL4Qykxf3meeCAJSvklyalxdnLklFkl3U6jq+QEJQ+MGtFCoQxQ65c+Tk14rjxDn42nM0eucJhgnJs4vRRM4P7PPXb/mgf1AR+ehNXDTR8zcEDzfzarXBTz/5TSETv3QK3WhuyltTdxnnOMi6TRuMsLA6+dj3bgVGSkGx9p9odKZX7iAFuQ8n1rShE0O9zWkqmDL/ZSeWE8sHotjcob4KRpWJE1iJjqhs77kXmWOrLk09YB6lMIzq1BlEmYLZFFZff2iVYbz/JEp5JBZ4qQIPXQ32PT7LUebSTxqD5tj998P/k+CMM84Oa6PixG9RYbS0Y1DjLtTmQOx7CsxVIZrkzmOyPYHKf9AywNQsHiBPZDGTQWetGxvji9lv8AeRcs8/58RzUxPOrO1ZXDLzfrK0byhxsIQMVirPD/wGclavDif8L6UM+eIJBKa0GUbBTz/F3m8VXJz1XP75RSEL/GL5EXB4UXy2RfPfzdM7PF/t/01vJX4G0d7Q38NDrZ6aMn5Y2IP2JrS5rdHPSjp2eh8yda8Xf9TicKJysio1Ye6dpKhemctTz0paEBpKsUXGO95kr/M26ru1YF9V8Hq05Yz+5LxIveerXe/bphyVbkrAo7oimR7u6VunERjI9Vz85Gq2qrUrG4k8I2Ng24atNLqYkCk8oRn2lWCabwCtf/CCLxhD2tOniIEEBFx9oD9DgcPyXydCbI52C+IlsULrsDMajz8aRNUJRlmVluLMuVcy8SmGKRRsbvzrprL/W4m73wvMWveDCirM284cV9gaFG0v1+Xy7i0pZl5w5BX+Ff6CwJNKhmujz178u/y7jejl6uNc3U0wKWHkTT8+zDqZpZdwOD7v36g23YwXMgUcvBQYJJXtNRQkxvvptt7uQdwnzH2cuXs4KzqJuYx7xaWOYRq8MbEtmTW1qJ++YCPp2x0YIADTfYdfOIWFNBXYgF7Yv7Ktc2/DXc+ll4LqlBqqLijMrLZ7Cp7tx6OKra/UUJsJbBtAjWcs4F//wONvsUDQN/n/+AVjJJnledf+PU8nw1136sH45KAVML6rWoVjXSVdwZFRg6HkWm88bFRLRubox00vfgz26ylrso9LXkqyYCGe7kQrzNMa6RaKP/9AdEnTlEurs5NMgNWebs4SZad/7tat2Q8kX91DTNTuK9/e4TPiOUK6sbZUOqbdRhJZmZtoz/mSp3L2bYGJC7d+xVnbpyLTnn428iM/dRNGw7pFfCXJuxoqtizgivjJC1gMz8Xtg9Z4vKu0+SUlF4ZTF4yg5ZOvWlY4MXBFUyjUoSsYAxeozyE578VEqhb9bTdQfXr6zXzw2kJc43n0pNSIx+0z8lTMuqowm8v757syrc4h/aE6+d1x9vAwrhJEmOd22a6x/j+QoPLUE8TcaseMk454qGooai0qRULvKh0YgWvt90uj/dhIuTq0Vk1RWiIiNyPTMSdeFgf7MTvfv4sbpeHn6snS+PmU2DFDPstr7OZYhStuWX2ynnE6dZeUqjhRRZiilASsYd7q52BnWHwdIotpY53SHFQOXkUc/TAL/i48+SPqRi1vFtqNU5R4bv+AowhOvtNY/du4P5s7AyL++b+B/mMx503+CTTjQMeEQTFRCOdjO+6O4Nz+pJuFxf+M/6RUC0Mt65BKgFLOJrsNFLZKoRnV8+pzZbD7eeR1KtqImtAKkEIvlavKIoJeDyf8s3rdHNomY8MCllJyA7F5gWa+AahXpZ0JVfUG/BwI86di87IzK3xGCZQEfeuhb4YZWytj9R8jygY4R2oNQNFYVXLbVJ5UKRTmeEvNyeekOmY2+w644B8BsDZsWizDdFLtCyTL5Sivv91hvPNlRWV4vgjmW1bb80TgGIPewuSYJVm5wagreBWztblCN44gf/W31U81VnSzB7jZlw2Gd5c6ESEQUdTLdSVC9hKpuit0AbJEemu6yE/IPdHy+FxZUG1fYUX2PsMhVydateJl+5hjsbKz0EWZBLF9bFwXJ2uCGQfO9R0pvkskACCA9orQH4druNdqaVmzkjxzU2jbv34enMQ2QXDGm6cBFtGCnJ82jTC2tMsFekc5cJz79GmyGCmYcs+fTjDd9MZlyJrmlW0Qjtac4RG5dE+D1Q3VxEt6DsCBvwYIoozXJ/hNtERvmHOl7HsAyXaESzYnxMnDg8/PtOTuenUpUxA7MDyHXBqXivP+YcIvtNLNDI80JB3qPbLwxIL2ox8Sr+4uLBOxU6xGuzxwhTpWjkyDFoABfyr8vim2ouqamV+UNnVSz1vv9256DVj249XesOL1gbumTqwiZljMrsy3D4ORjx5OnFE9hlG/3/OoXAEBUmFQWizB8BnBzdT//6c87aRCTxLQozsyhYKGBpmjEsnxRXiSVR8e85LcAdwiuane4x3UvQ8iZTMqYOibTqg+D7xHVu2fnLuGZq3etVT/j7X5g0gkE6lprsia+ZUaeaaGdK/48Fd4Wm8db+N1Srt2IYayk0rGSqNaOospvi36Dz+agKyANa5NMoJrK4ikADv0XtqART7kEer5WMcaQS/P8MaeoJ1M3A7wr/M6YhywbUlP8tlUlifH28KSoTA0qZBJszVLkyZ1b2G4l4eOdBR6M5tgmKMxrU5szU4JvLTwlCiPaMx7dPttUoA9K8gG7xZ7exkp6P5xhsGBmdrLiMHAI73KGEOEhovAoEuPEx1cP+ZZuhi2dlbd0G+Q/LJM9vK6nz92I2LfZngUtUItRDYee0sqUg4iBWxPeUDnfkFr26BulTF5gbD8zSbgoKg5AmcDBi8fWk3EvjgDucylLBl4F0B3HSabZfh3eZPih8v7boxP0Wj0IHgEykRGVCbP4XLz3VNC0GHRACZaUqnq1S6kZIlJt3OOAhe3z8n9AXJa684gyANmoySpckNBLNRmvR2zoArTN85WEvVHlzhsQ7GghOGXM4lnMjR+WYAZz789v+kUghSvmAUragW5vP/rLCfz3rUynhQjw/d/eqP2LNtWMc/4bXjw/Om/DJ/ct5u5iBNitt/r5d27a/MgfxiaAAAAAAAAAAAAAAAAA==";
// this handheld's own outline when its DMI name is known (main.py HANDHELD_ART); else the generic one above
let HH_NAME = ""; // the exact handheld the outline shows (e.g. "Lenovo Legion Go S"), "" with the generic outline
getHandheldArt().then((a) => { if (a?.svg) {
    ICONS.handheld = a.svg;
    HH_NAME = a.name;
} }).catch(() => { });
const SCR = (inner) => `<svg viewBox="0 0 120 56" width="96" height="45" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`;
const SCREEN_ICONS = {
    tv: SCR(`<rect x="14" y="3" width="92" height="42" rx="1.5"/><path d="M28 45 L22 53 H30 M92 45 L98 53 H90"/>`),
    superwide: SCR(`<path d="M4 7 Q60 2 116 7 V38 Q60 33 4 38 Z"/><path d="M60 36 V48 M48 50 H72"/>`),
    ultrawide: SCR(`<rect x="19" y="4" width="82" height="34" rx="2"/><path d="M60 38 V48 M48 50 H72"/>`),
    monitor: SCR(`<rect x="27" y="3" width="66" height="38" rx="3"/><path d="M60 41 V50 M48 52 H72"/>`),
};
// a screen's picture from what it reports (any brand): shape from its resolution, TV from its name, or HDMI and 40" or more
const screenIcon = (model, detail) => {
    const m = detail.match(/(\d+)x(\d+)/);
    const r = m ? Number(m[1]) / Number(m[2]) : 16 / 9;
    const inch = Number(detail.match(/(\d+)"/)?.[1] ?? 0);
    if (r >= 3.2)
        return SCREEN_ICONS.superwide;
    if (r >= 2.2)
        return SCREEN_ICONS.ultrawide;
    if (/\bTV\b/i.test(model) || (/HDMI/.test(detail) && inch >= 40))
        return SCREEN_ICONS.tv;
    return SCREEN_ICONS.monitor;
};
const glassesIcon = (_brand) => ICONS.display; // glasses without a picture: a plain screen
// The glasses' own product picture for the plug-in pop-up, from the maker's shop, loaded when shown (not shipped in the
// plugin); glasses without one, or offline, show XR_FRONT. white: the picture has a white background, cut out below.
const SHOP = "https://cdn.shopify.com/s/files/1/";
const XR_PHOTOS = [
    [/viture.*luma/i, "0762/8760/7065/files/nav-glasses-luma-series.png"],
    [/viture.*pro/i, "0762/8760/7065/files/nav-glasses-viture-pro-2.png"],
    [/viture/i, "0762/8760/7065/files/nav-glasses-the-beast.png"],
    [/rog/i, "0832/4671/1067/files/XREAL_ROG___2400x2400_09.jpg", true],
    [/xreal|nreal/i, "0832/4671/1067/files/R-6V-N-Gina-04.png"],
    [/rayneo|tcl|nxtwear/i, "0688/8642/9983/files/PP1-air_4_pro_e44fd4cd-68af-4ebc-8314-2a86c80eec11.png", false, true], // crop: the shop logo above
    [/rokid/i, "0628/5636/4211/files/001_3d8988bd-fbc0-4eb7-be8b-e63bf17b612f.jpg", true],
];
const glassesPhoto = (brand, model) => {
    const m = XR_PHOTOS.find(([re]) => re.test(`${brand ?? ""} ${model ?? ""}`));
    return m ? { url: `${SHOP}${m[1]}?width=600`, white: !!m[2], crop: !!m[3] } : { url: XR_FRONT, white: false, crop: false };
};
// White around the glasses -> transparent: flood fill from the picture's edges over near-white, so a white-background
// picture sits on the dark pop-up like the others (white inside the glasses, e.g. reflections, is not reached).
const cutWhite = (url) => new Promise((ok, fail) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = fail;
    img.onload = () => {
        const c = document.createElement("canvas"), W = c.width = img.naturalWidth, H = c.height = img.naturalHeight;
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, W, H), p = d.data, seen = new Uint8Array(W * H), st = [];
        const lo = (k) => Math.min(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]);
        const bg = (k) => lo(k) > 205 && Math.max(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) - lo(k) < 20;
        // edge pixels are part white: fade them and take the white back out of their colour, so no light halo is left
        const clear = (k) => {
            const a = Math.max(0, Math.min(255, (247 - lo(k)) * 8));
            p[k * 4 + 3] = a;
            if (a > 0 && a < 255)
                for (let i = 0; i < 3; i++)
                    p[k * 4 + i] = Math.max(0, Math.round((p[k * 4 + i] - 255 * (1 - a / 255)) / (a / 255)));
        };
        for (let x = 0; x < W; x++)
            st.push(x, (H - 1) * W + x);
        for (let y = 0; y < H; y++)
            st.push(y * W, y * W + W - 1);
        while (st.length) {
            const k = st.pop();
            if (seen[k] || !bg(k))
                continue;
            seen[k] = 1;
            clear(k);
            const x = k % W;
            if (x > 0)
                st.push(k - 1);
            if (x < W - 1)
                st.push(k + 1);
            if (k >= W)
                st.push(k - W);
            if (k < W * (H - 1))
                st.push(k + W);
        }
        // background showing through gaps in the frame (between the arms, above the lenses): enclosed pure-white areas
        // too, when bigger than a highlight
        const pure = (k) => lo(k) > 240 && Math.max(p[k * 4], p[k * 4 + 1], p[k * 4 + 2]) - lo(k) < 12;
        for (let k0 = 0; k0 < W * H; k0++) {
            if (seen[k0] || !pure(k0))
                continue;
            const area = [], q = [k0];
            seen[k0] = 2;
            while (q.length) {
                const k = q.pop();
                area.push(k);
                const x = k % W;
                for (const n of [x > 0 ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W])
                    if (n >= 0 && n < W * H && !seen[n] && bg(n)) {
                        seen[n] = 2;
                        q.push(n);
                    }
            }
            if (area.length > W * H / 2000)
                for (const k of area)
                    clear(k);
        }
        // the outermost 2 px of the glasses are still a light grey blend with the white: fade those by how light they are
        for (let pass = 0; pass < 2; pass++) {
            const rim = [];
            for (let k = W; k < W * (H - 1); k++) {
                const x = k % W;
                if (x === 0 || x === W - 1 || p[k * 4 + 3] < 255 || lo(k) < 120)
                    continue;
                if (p[(k - 1) * 4 + 3] < 128 || p[(k + 1) * 4 + 3] < 128 || p[(k - W) * 4 + 3] < 128 || p[(k + W) * 4 + 3] < 128)
                    rim.push(k);
            }
            for (const k of rim) {
                const a = Math.max(0, Math.min(255, Math.round((250 - lo(k)) * 2)));
                p[k * 4 + 3] = a;
                if (a > 0 && a < 255)
                    for (let i = 0; i < 3; i++)
                        p[k * 4 + i] = Math.max(0, Math.round((p[k * 4 + i] - 255 * (1 - a / 255)) / (a / 255)));
            }
        }
        g.putImageData(d, 0, 0);
        ok(c.toDataURL("image/png"));
    };
    img.src = url;
});
const Pic = ({ url, white, crop, width, minH = 180 }) => {
    const [src, setSrc] = SP_REACT.useState(white ? "" : url);
    SP_REACT.useEffect(() => { if (white)
        cutWhite(url).then(setSrc, () => setSrc(XR_FRONT)); }, [url, white]);
    const own = src !== XR_FRONT;
    return SP_JSX.jsx("img", { src: src || undefined, onError: () => setSrc(XR_FRONT), style: { width: `${width}px`, height: "auto", display: "block", minHeight: src ? undefined : `${minH}px`,
            ...(own && crop ? { aspectRatio: "4 / 3", objectFit: "cover", objectPosition: "50% 85%" } : {}),
            ...(own && url !== XR_FRONT ? { filter: "drop-shadow(0 0 14px rgba(150,180,255,0.22))" } : {}) } }); // a soft glow keeps dark glasses visible on the dark pop-up
};
// "3840x1200 @ 60 Hz" -> "Ultrawide 32:9 · 3840x1200 @ 60 Hz" when the screen is that wide (glasses switched to ultrawide)
const modeText = (detail) => {
    const m = detail.match(/(\d+)x(\d+) @ \d+ Hz/);
    if (!m)
        return "";
    return (Number(m[1]) / Number(m[2]) >= 3 ? "Ultrawide 32:9 · " : "") + m[0];
};
// every screen Game Mode can go to while the eGPU is attached: the handheld itself, screens on its USB-C (XR glasses),
// and the eGPU's monitors/TVs (an off TV only when TV control can switch it on)
const screenTargets = (s, tvWakes) => [
    { name: "eDP-1", label: "the handheld screen", detail: "Games still run on the eGPU", icon: ICONS.handheld, xr: false },
    ...(s.handheld_displays ?? []).map((d) => ({ name: d.name, label: d.model || d.name, xr: !!d.xr, icon: d.xr ? glassesIcon() : screenIcon(d.model || "", d.detail || ""), photo: d.xr ? glassesPhoto(d.brand, d.model) : null, // that model's own picture, as in the pop-up
        detail: `${d.xr ? "XR glasses passthrough" : "External display on the handheld's USB-C"} · ${modeText(d.detail)} · games run on the eGPU` })),
    ...s.displays.filter((d) => d.state !== "off" || tvWakes).map((d) => ({ name: d.name, label: d.model || d.name, xr: false, icon: screenIcon(d.model || "", d.detail || ""),
        detail: d.state === "off" ? "Off: choosing it turns it on" : d.detail })),
];
const screenState = { "in-use": "on", "other-input": "other input", standby: "asleep", off: "off" };
const vt = (v) => (v.match(/\d+/g) ?? ["0"]).slice(0, 3).reduce((a, x) => a * 1000 + Number(x), 0);
// NV GPU Buddy mode (experimental, a BUILT-IN NVIDIA card): the same plugin under its own name, without the eGPU parts.
// Every `nvb` branch below is for that mode only; an eGPU install never reports the track and renders as before.
const APP_NAME = { v: "EGPU Buddy" };
const appName = () => APP_NAME.v;
const PLUGIN_VERSION = "0.7.223";
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
// The percentage follows real stages (and real compile output); the running clock shows it is alive between stage changes.
const Progress = ({ pct, title, step, started, expect }) => (SP_JSX.jsxs("div", { style: { width: "100%", boxSizing: "border-box", padding: "4px 0" }, children: [SP_JSX.jsxs("div", { style: { display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }, children: [SP_JSX.jsx("span", { children: title }), SP_JSX.jsxs("span", { children: [Math.round(pct), "%"] })] }), SP_JSX.jsx("div", { style: { width: "100%", height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.15)", overflow: "hidden" }, children: SP_JSX.jsx("div", { style: { width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", background: "#1a9fff", transition: "width .4s" } }) }), SP_JSX.jsx("div", { style: { fontSize: "12px", marginTop: "4px", whiteSpace: "normal" }, children: step }), SP_JSX.jsxs("div", { style: { fontSize: "11px", opacity: 0.75, marginTop: "2px", whiteSpace: "normal" }, children: [started ? `${mmss(Date.now() / 1000 - started)} elapsed` : "", expect ? ` · usually ${expect}` : ""] }), SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.75, marginTop: "2px", whiteSpace: "normal" }, children: "You can close this menu: it continues, and a notification appears when it is done." })] }));
// one line per row: values are kept short below, and anything still too long for a narrow screen ends in "…" instead of
// breaking mid-word onto a second line ("RTX 5 / 060 Ti", seen on a 5120x1440 monitor and on the handheld panel)
const Row = ({ k, v }) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: k, focusable: false, bottomSeparator: "none", children: SP_JSX.jsx("span", { style: { fontSize: "12px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "block", maxWidth: "100%" }, children: v || "—" }) }) }));
// the screen's own name ("X49 V") instead of its connector ("DP-7") where the EDID gives one
const screenName = (s) => s.output.startsWith("eDP") ? "the handheld screen" : [...s.displays, ...(s.handheld_displays ?? [])].find((d) => d.name === s.output)?.model || s.output;
const gpuName = (n) => (n ?? "").replace(/^NVIDIA\s+(GeForce\s+)?/i, "");
// "alsa_output.pci-0000_03_00.1.HiFi__HDMI1__sink" -> "eGPU HDMI 1"; the built-in card -> "Built-in"
const audioName = (sink, bdf) => {
    if (!sink)
        return "";
    const port = sink.match(/(HDMI|DP)(\d*)/i);
    const busDev = bdf.replace(/^0000:/, "").replace(/\.\d$/, "").replace(":", "_");
    if (busDev && sink.includes(busDev))
        return `eGPU${port ? ` ${port[1].toUpperCase()}${port[2] ? " " + port[2] : ""}` : ""}`;
    if (/bluez/i.test(sink))
        return "Bluetooth";
    if (/usb/i.test(sink))
        return "USB audio";
    if (/pro-output|analog|speaker/i.test(sink))
        return "Built-in";
    return sink.replace(/^alsa_output\.(pci-0000_)?/, "").replace(/\.(pro-output-0|.*__sink)$/, "");
};
function stateLine(s) {
    if (!s.present)
        return s.driver_loaded ? "eGPU off the bus (driver still loaded)" : "No eGPU attached";
    if (s.game_mode)
        return s.on_egpu ? `Attached — Game Mode on ${screenName(s)}` : s.egpu_handheld ? `Attached — Game Mode on ${screenName(s)}, games on the eGPU` : "eGPU present — Game Mode on the handheld screen";
    return "eGPU present (Desktop)";
}
// Beta driver trial: a progress screen that opens by itself whenever Game Mode starts while a trial runs (it restarts
// twice: onto the handheld at the Safe Detach, onto the monitor at the attach), and once more with the result.
let trialOpen = false;
function TrialModal({ closeModal }) {
    const [t, setT] = SP_REACT.useState(null);
    SP_REACT.useEffect(() => {
        let alive = true;
        const tick = async () => { try {
            const x = await getTrial();
            if (alive)
                setT(x);
        }
        catch { /* backend restarting */ } };
        tick();
        const i = setInterval(tick, 1000);
        return () => { alive = false; clearInterval(i); };
    }, []);
    const done = !!t && !t.running;
    const back = !!t && (t.state === "reverting" || t.state === "reverted");
    const close = () => { trialOpen = false; if (done)
        ackTrial(); closeModal?.(); };
    return (SP_JSX.jsx(DFL.ConfirmModal, { strTitle: !t ? "NVIDIA driver" : done ? (t.state === "kept" ? `Driver ${t.to} installed` : t.state === "reverted" ? `Back on driver ${t.from}` : "Driver switch failed") : back ? `Returning to driver ${t.from}` : `Installing driver ${t.to}`, strDescription: !t ? "…" : done
            ? SP_JSX.jsx("div", { style: { fontSize: "14px", color: t.state === "kept" ? "#4caf50" : t.state === "failed" ? "#ff6b6b" : "#f0b429" }, children: t.message })
            : SP_JSX.jsx(Progress, { pct: t.progress, title: back ? "Reverting" : "Installing", step: t.step, started: t.started, expect: back ? "3-5 minutes" : "5-20 minutes" }), bAlertDialog: true, strOKButtonText: done ? "OK" : "Working… (B hides this)", bOKDisabled: !done, onOK: close, onCancel: close, closeModal: close }));
}
// The connected card does not run on the installed driver (0.7.334): asked by itself once per Game Mode start, and from the
// button in Setup & updates. One press installs the right driver through the same switch, with its automatic return.
const SERIES = "RTX 50, 40, 30, 20 and GTX 16";
const fitDialog = (t, done, run) => {
    const go = async (fn) => { done?.(); if (run) {
        run(fn);
        return;
    } const r = await fn(); toaster.toast({ title: appName(), body: r.message, duration: 10000 }); };
    const how = `The driver is downloaded from NVIDIA and built on this device (10-20 minutes, about 6 GB free space needed), then the eGPU is attached with it and checked. If it does not come up, driver ${t.installed} comes back by itself. Keep the charger and the eGPU connected.`;
    if (t.fit === "unsupported")
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "This card is not supported", strDescription: `The connected NVIDIA card is older than EGPU Buddy's drivers. Supported: ${SERIES}, and GTX 10 (testing). You can unplug the eGPU.`, bAlertDialog: true, strOKButtonText: "OK", onOK: () => done?.(), onCancel: () => done?.() }));
    else if (t.fit === "needs-main")
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "This card needs the main driver", strDescription: `The GTX 10 series driver ${t.installed} is installed, and the connected card is newer. It needs driver ${t.main}.\n\n${how}`, strOKButtonText: `Install driver ${t.main}`, strCancelButtonText: "Later", onOK: () => go(startTrial), onCancel: () => done?.() }));
    else
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Your ${t.card || "GTX 10 card"} needs another driver`, strDescription: `The installed driver ${t.installed} only runs ${SERIES} cards. GTX 10 series cards need NVIDIA's driver ${t.gtx10}. This is new in EGPU Buddy and still being tested.\n\n${how}`, strOKButtonText: `Install driver ${t.gtx10}`, strCancelButtonText: "Later", onOK: () => go(startGtx10), onCancel: () => done?.() }));
};
const fitLine = (t) => t.fit === "needs-580" ? `Your ${t.card} needs driver ${t.gtx10}` : t.fit === "needs-main" ? `The connected card needs driver ${t.main}` : t.fit === "unsupported" ? "The connected card is not supported" : "";
let fitAsked = "";
const maybeShowTrial = async () => {
    if (trialOpen)
        return;
    const t = await getTrial();
    const recent = t.started && Date.now() / 1000 - t.started < 7200;
    if (recent && (t.running || (["kept", "reverted", "failed"].includes(t.state) && !t.acked))) {
        trialOpen = true;
        DFL.showModal(SP_JSX.jsx(TrialModal, {}));
        return;
    }
    if (t.fit_offer && fitAsked !== `${t.fit} ${t.card}`) {
        fitAsked = `${t.fit} ${t.card}`;
        trialOpen = true;
        fitDialog(t, () => { trialOpen = false; });
        return;
    }
    // 0.7.300: driver 620 is the main driver. A 610 / 615 machine is asked once per Game Mode start (Later = next time), only on
    // the eGPU's screen with no game running (the backend checks that); any outcome of the switch ends the asking.
    if (t.switch_offer && !switchAsked) {
        switchAsked = true;
        trialOpen = true;
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Switch to NVIDIA driver ${t.main}?`, strDescription: `Driver ${t.main} is now EGPU Buddy's main driver: most testers run it without problems. The eGPU is safely detached, the driver is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed), then the eGPU is attached with it and checked. If it does not come up, your current driver ${t.main_update ? t.installed : t.current === "fallback" ? t.fallback : t.old} is put back and attached again by itself, also after a reset or hang. Keep the charger and the eGPU connected. Later: asked again next time; you can also switch any time in Setup & updates.`, strOKButtonText: "Switch now", strCancelButtonText: "Later", onOK: async () => { trialOpen = false; const r = await startTrial(); toaster.toast({ title: appName(), body: r.message, duration: 10000 }); }, onCancel: () => { trialOpen = false; } }));
    }
};
let switchAsked = false; // per plugin load: a new Game Mode session (Steam restart) asks again
// Steam menu fix for Big Art mode (NVIDIA eGPU only, opt-in): asked once per Game Mode start while Big Art is on and the
// fix is off (an attach restarts Game Mode, so a new attach asks again); and when it is on but this Steam started without
// it (after an update or an attach), a Game Mode restart is offered once. The backend decides: NVIDIA route, no game.
let suiAsked = false, suiPendingAsked = false, suiOpen = false;
const maybeOfferSteamUi = async () => {
    if (suiOpen || trialOpen)
        return;
    const o = await getSteamUi();
    if (o.offer && !suiAsked) {
        suiAsked = true;
        suiOpen = true;
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Fix the Big Art menu on the NVIDIA eGPU?", strDescription: "Big Art mode is on. On an NVIDIA eGPU, Steam's own interface compositor cannot start, so the main menu slides in over a black bar. EGPU Buddy can supply what it is missing (on the NVIDIA GPU, no Steam file is changed). Game Mode restarts once to apply it. You can switch it off any time in Setup.", strOKButtonText: "Turn on and restart", strCancelButtonText: "Not now", onOK: async () => {
                suiOpen = false;
                const r = await setSteamUi(true);
                toaster.toast({ title: appName(), body: r.message });
                if (r.ok && r.restart) {
                    const g = await restartGamemode();
                    toaster.toast({ title: appName(), body: g.message });
                }
            }, onCancel: () => { suiOpen = false; } }));
    }
    else if (o.pending && !suiPendingAsked) {
        suiPendingAsked = true;
        suiOpen = true;
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Steam menu fix: restart Game Mode?", strDescription: "The Steam menu fix for Big Art mode is on, but Steam was started without it (after an update or a new attach). Restarting Game Mode applies it.", strOKButtonText: "Restart Game Mode", strCancelButtonText: "Later", onOK: async () => { suiOpen = false; const g = await restartGamemode(); toaster.toast({ title: appName(), body: g.message }); }, onCancel: () => { suiOpen = false; } }));
    }
};
// Intel MSI Claw / Acer Predator Atlas 8 without ClawDeck: offered once per plugin load (Not now = never again), from
// ClawDeck's official GitHub release through Decky's own installer with GitHub's checksum. The backend decides (Intel only).
// Acer Predator Atlas 8 on SteamOS / CachyOS without InputPlumber Atlas 8 support: Bazzite's stopgap controller
// config, asked once (either answer is final). The backend decides (Atlas 8, not Bazzite, no native config).
const getAtlas8FixOffer = callable("get_atlas8_fix_offer");
const setAtlas8Fix = callable("set_atlas8_fix");
let atlasAsked = false;
const maybeOfferAtlas8Fix = async () => {
    if (atlasAsked || suiOpen || trialOpen)
        return;
    atlasAsked = true;
    if (!(await getAtlas8FixOffer()).offer)
        return;
    DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Fix the Atlas 8 controller?", strDescription: "This system's InputPlumber does not support the Acer Predator Atlas 8 controller yet. EGPU Buddy can add the controller setup Bazzite uses: hold the left Task button for the Steam menu and hold the right Predator button for Quick Access. The controller no longer freezes after you press Guide, M1, M2 or the trigger-lock switches; that part is already on. When an InputPlumber update adds support for the Atlas 8, EGPU Buddy removes its copy and the update takes over. The controller restarts for a second.", strOKButtonText: "Turn on", strCancelButtonText: "Not now", onOK: async () => { const r = await setAtlas8Fix(true).catch(() => ({ ok: false })); toaster.toast({ title: appName(), body: r.ok ? "Atlas 8 controller fix on." : "Could not turn on the Atlas 8 controller fix." }); }, onCancel: () => { setAtlas8Fix(false).catch(() => { }); } }));
};
// Startup settings (kernel parameters) on AMD / Intel installs: written only when the user agrees (GitHub #19). The backend
// lists them (egpu-kernel-cmdline --choices); NVIDIA installs get an empty list and never see this.
const setKernelChoices = callable("set_kernel_choices");
const KERNEL_TEXT = {
    "pci": ["Reserve memory space for the eGPU", "Without it the eGPU may not start, or run slower."],
    "noaer": ["Ignore small connection errors", "Stops minor errors from resetting the connection. Needs the memory space setting."],
    "pcie_aspm=off": ["Keep the graphics card link awake", "Prevents dropouts. Can use slightly more battery."],
    "thunderbolt.clx=0": ["Keep the USB4 connection awake", "Prevents dropouts. Can use slightly more battery."],
    "thunderbolt.host_reset=0": ["Keep the USB4 connection at startup", "Helps the eGPU start when it is connected at power-on."],
    "iommu=pt": ["Direct memory access", "Can be faster. Easy Anti-Cheat's system check can fail with it."],
    "pcie_ports=native": ["Let Linux handle plugging and unplugging", "Without it, unplugging the eGPU may not be noticed."],
    "xe.max_vfs=0": ["Intel Arc startup fix", "Without it an Intel Arc eGPU may not start."],
};
const KERNEL_BLOCKED = {
    "amd_iommu=off": "Not needed: this system has memory translation turned off.",
    "iommu.passthrough=0": "Not available: your own setting asks for the opposite, often for anti-cheat.",
};
const KernelModal = ({ choices, ok, then, closeModal }) => {
    const asking = choices.some((c) => c.state === "ask");
    const rows = choices.filter((c) => c.state !== "blocked" && (!asking || c.state === "ask"));
    const blocked = choices.filter((c) => c.state === "blocked");
    const [on, setOn] = SP_REACT.useState(Object.fromEntries(rows.map((c) => [c.id, c.state !== "no"])));
    const [busy, setBusy] = SP_REACT.useState(false);
    const [err, setErr] = SP_REACT.useState("");
    const save = async (v) => {
        setBusy(true);
        setErr("");
        const r = await setKernelChoices(v).catch((e) => ({ ok: false, message: `${e}` }));
        setBusy(false);
        if (!r.ok) {
            setErr(r.message || "Could not save.");
            return;
        }
        toaster.toast({ title: appName(), body: r.message });
        closeModal?.();
        then?.();
    };
    const off = rows.filter((c) => !on[c.id]).length;
    return (SP_JSX.jsxs(DFL.ModalRoot, { closeModal: closeModal, onCancel: closeModal, children: [SP_JSX.jsx("div", { style: { fontSize: "20px", fontWeight: 700, marginBottom: "6px" }, children: asking ? `EGPU Buddy wants to change ${rows.length} startup setting${rows.length > 1 ? "s" : ""}` : "Startup settings" }), SP_JSX.jsx("div", { style: { fontSize: "13px", opacity: 0.8, marginBottom: "8px" }, children: "They keep the eGPU connection stable. Turn off any you do not want. Your choice is remembered for later updates and takes effect after a restart." }), rows.map((c) => SP_JSX.jsx(DFL.ToggleField, { label: `${(KERNEL_TEXT[c.id] ?? [c.id])[0]}`, description: `${KERNEL_TEXT[c.id]?.[1] ?? ""} (${c.id === "pci" ? "pci=realloc=on,\u2026" : c.id === "noaer" ? "pci=\u2026,noaer" : c.id})`, checked: on[c.id], disabled: busy, onChange: (v) => setOn({ ...on, [c.id]: v }) }, c.id)), blocked.map((c) => SP_JSX.jsx(DFL.ToggleField, { label: (KERNEL_TEXT[c.id] ?? [c.id])[0], description: `${KERNEL_BLOCKED[c.by ?? ""] ?? "Not available on this system."} (${c.by})`, checked: false, disabled: true }, c.id)), off > 0 && SP_JSX.jsxs("div", { style: { fontSize: "13px", color: "#ffc82c", margin: "8px 0" }, children: [off, " turned off. Without ", off > 1 ? "them" : "it", " the eGPU can drop out, freeze the system or fail to start. You can change this later in Setup & updates."] }), err && SP_JSX.jsx("div", { style: { fontSize: "13px", color: "#ff6b6b", margin: "8px 0" }, children: err }), SP_JSX.jsxs(DFL.Focusable, { style: { display: "flex", gap: "8px", marginTop: "12px" }, children: [SP_JSX.jsx(DFL.DialogButton, { disabled: busy, onClick: () => save(on), children: busy ? "Saving\u2026" : ok }), asking && SP_JSX.jsx(DFL.DialogButton, { disabled: busy, onClick: () => save(Object.fromEntries(rows.map((c) => [c.id, false]))), children: "Keep all of mine" }), SP_JSX.jsx(DFL.DialogButton, { disabled: busy, onClick: closeModal, children: "Cancel" })] })] }));
};
const getKernelAsk = callable("get_kernel_ask");
const maybeAskKernel = async () => {
    if (suiOpen || trialOpen)
        return;
    const choices = await getKernelAsk();
    if (choices.length)
        DFL.showModal(SP_JSX.jsx(KernelModal, { choices: choices, ok: "Apply" }));
};
const getClawdeckOffer = callable("get_clawdeck_offer");
const dismissClawdeckOffer = callable("dismiss_clawdeck_offer");
let clawAsked = false;
const maybeOfferClawdeck = async () => {
    if (clawAsked || suiOpen || trialOpen)
        return;
    clawAsked = true;
    const o = await getClawdeckOffer();
    const be = window.DeckyBackend;
    if (!o.url || !be?.call)
        return;
    DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Install ClawDeck for the ${o.device}?`, strDescription: `ClawDeck (by IHulkSmashI) adds what Linux lacks on this handheld: power profiles and TDP, fans, the VRR range, the extra buttons and XeSS on Intel's XMX cores. It works alongside EGPU Buddy: while a game runs on the eGPU, EGPU Buddy keeps ClawDeck's Intel graphics driver out of that game. Version ${o.version} is downloaded from ClawDeck's official GitHub page and checked; Decky asks you to confirm.`, strOKButtonText: "Install from GitHub", strCancelButtonText: "Not now", onOK: async () => { try {
            await be.call("utilities/install_plugin", o.url, "ClawDeck", o.version, o.hash, 0);
        }
        catch {
            toaster.toast({ title: appName(), body: "Could not start the ClawDeck install." });
        } }, onCancel: () => { dismissClawdeckOffer().catch(() => { }); } }));
};
const getGpuKeep = callable("get_gpu_keep");
const setGpuKeep = callable("set_gpu_keep");
const getShaders = callable("get_shaders");
const deleteShaders = callable("delete_shaders");
const addPreset = callable("add_preset");
const removePreset = callable("remove_preset");
const mb = (b) => b >= 1 << 30 ? `${(b / (1 << 30)).toFixed(1)} GB` : `${Math.round(b / (1 << 20))} MB`;
// EGPU Buddy's own Quick Access tab, the way Decky adds its own (Decky's internal tabs hook, as DeckyHub does). Decky
// renamed or without it: nothing happens and the plugin stays in Decky's list as always.
const QAM_TAB_ID = 0x45474255; // "EGBU": clear of Steam's tabs and Decky's 999
function QamPanel() {
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("div", { className: DFL.staticClasses.Title, style: { position: "sticky", top: 0, paddingRight: 16 }, children: appName() }), SP_JSX.jsx(DFL.Focusable, { style: { paddingTop: 16 }, children: SP_JSX.jsx(Content, {}) })] }));
}
// Decky's tabs hook appends its whole tab list to Steam's tab array whenever the number of Decky tabs there differs from
// its list, without taking the old ones out, and Steam keeps that array between redraws: every show / hide of our tab
// (the toggle, "only while an eGPU is attached", a plugin update) stacked another copy of Decky's tab and ours in the
// sidebar (Czeladnik, 0.7.315: a column of plug and GPU icons). Wrapped once per hook instance, only where our tab is used:
// when the counts differ, the old Decky entries are taken out first, so Decky adds one set.
const fixTabsRender = (h) => {
    if (!h || h.__egpuDedup || typeof h.render !== "function")
        return;
    const orig = h.render;
    h.render = function (existing, visible) {
        try {
            if (Array.isArray(existing) && Array.isArray(this.tabs)
                && existing.filter((t) => t?.decky).length !== this.tabs.length) {
                for (let i = existing.length - 1; i >= 0; i--)
                    if (existing[i]?.decky)
                        existing.splice(i, 1);
            }
        }
        catch { /* leave Decky's own behaviour */ }
        return orig.call(this, existing, visible);
    };
    h.__egpuDedup = true;
};
const qamTab = (on) => {
    const h = window.__TABS_HOOK_INSTANCE;
    if (typeof h?.add !== "function" || typeof h?.removeById !== "function")
        return;
    fixTabsRender(h);
    h.removeById(QAM_TAB_ID);
    if (on)
        h.add({ id: QAM_TAB_ID, title: null, content: SP_JSX.jsx(QamPanel, {}), icon: SP_JSX.jsx(BsGpuCard, {}) });
};
// the tab's options (read at load and on each change) and, with "only with an eGPU", the bus check every 5 s
const tabPref = { on: false, egpuOnly: false, shown: false };
const tabSync = async () => {
    const want = tabPref.on && (!tabPref.egpuOnly || (await getKeepAwake()).egpu);
    if (want !== tabPref.shown) {
        tabPref.shown = want;
        qamTab(want);
    }
};
const tabPrefs = (g) => {
    tabPref.on = !!g.qam_tab;
    tabPref.egpuOnly = !!g.qam_tab_egpu_only;
    if (tabPref.on)
        fixTabsRender(window.__TABS_HOOK_INSTANCE); // copies left by earlier versions go at the next redraw
    return tabSync();
};
const keepPage = { on: false, tab: "main" };
// ROG Ally / XG Mobile: opening an NVIDIA settings dropdown remounts the menu there, which dropped the picked value before
// Apply (SilverplayerX, 0.7.226: "nothing can be changed"). Kept here like the page, on that machine only.
const keepNv = { v: null };
// Everything both looks share: the live state, the actions and the longer blocks. Classic (the one long side panel) passes
// nothing and loads what its tab shows; the new look (panel + full pages) names what it shows in `need`, is always
// "visible" on a full page, and never greys out the control the controller is on while a change is applied.
// the new look builds one page at a time: each starts with the values read last, then reads them again
const kept = {};
function useKept(key, on) {
    const [v, set] = SP_REACT.useState(on ? kept[key] ?? null : null);
    return [v, (x) => { if (on)
            kept[key] = x; set(x); }];
}
function useBuddy(modern) {
    const qaVisible = useQuickAccessVisible(), visible = modern?.full || qaVisible;
    const needs = modern?.need.join(" ") ?? "";
    const wants = (n) => visible && !!modern?.need.includes(n);
    const [tab, setTab_] = SP_REACT.useState(keepPage.on ? keepPage.tab : "main");
    const setTab = (t) => { ui(`page ${keepPage.tab} -> ${t}`); keepPage.tab = t; setTab_(t); };
    SP_REACT.useEffect(() => { ui(`menu mounted on page ${keepPage.on ? keepPage.tab : "main"} (kept: ${keepPage.on})`); return () => ui(`menu unmounted (page ${keepPage.tab})`); }, []);
    SP_REACT.useEffect(() => { ui(`panel ${visible ? "open" : "closed"} (page ${keepPage.tab})`); }, [visible]);
    const [nv, setNv] = useKept("nv", !!modern);
    const [nvEdit, setNvEdit_] = SP_REACT.useState(keepPage.on ? keepNv.v : null);
    const setNvEdit = (v) => { if (keepPage.on)
        keepNv.v = v; setNvEdit_(v); };
    const [live, setLive_] = useKept("live", !!modern);
    const [amd, setAmdS] = useKept("amd", !!modern);
    const [amdEdit, setAmdEdit] = SP_REACT.useState(null);
    const [ags, setAgs] = useKept("ags", !!modern);
    const [pr, setPr] = SP_REACT.useState(null);
    const [gs, setGs] = useKept("gs", !!modern);
    const [logOpen, setLogOpen] = SP_REACT.useState(""); // logs stay folded away unless asked for
    const [su, setSu] = useKept("su", !!modern);
    const [up, setUp] = useKept("up", !!modern);
    const [tv, setTv] = useKept("tv", !!modern);
    const [trm, setTrm] = useKept("trm", !!modern);
    const [vram, setVram] = useKept("vram", !!modern);
    const [cecAdv, setCecAdv] = SP_REACT.useState(false);
    const [lab, setLab] = useKept("lab", !!modern); // NVIDIA settings > Advanced Tinkering, loaded when opened
    const [drv, setDrv] = useKept("drv", !!modern); // Driver Lab: versions + last check, loaded when opened
    const [drvPick, setDrvPick] = SP_REACT.useState("");
    const [perGame, setPerGame] = SP_REACT.useState(false); // the per-game picker is shown only when asked for
    const [labScope, setLabScope] = SP_REACT.useState(""); // "" = all games, else a Steam appid (per-game experiments)
    const loadDrv = async () => { const v = await nvLabCmd(["driver", "versions"]), st = await nvLabCmd(["driver", "status"]); setDrv({ ...(v.data ?? {}), ...(st.data ?? {}) }); };
    const [vers, setVers] = SP_REACT.useState(null); // "Install another version"
    const [pickVer, setPickVer] = SP_REACT.useState(""); // "CEC advanced" folded by default
    const [tpad, setTpad] = useKept("tpad", !!modern);
    const [ad, setAd] = useKept("ad", !!modern);
    const [mm, setMm] = useKept("mm", !!modern);
    SP_REACT.useEffect(() => { if (wants("mm") || (visible && tab === "setup"))
        getModManiac().then(setMm).catch(() => setMm(null)); }, [visible, tab, needs]);
    const [usb4, setUsb4] = SP_REACT.useState({});
    const [report, setReport] = SP_REACT.useState(null);
    const [share, setShare] = SP_REACT.useState(null);
    const [gr, setGr] = useKept("gr", !!modern);
    const [sui, setSui] = useKept("sui", !!modern);
    const [lpad, setLpad] = useKept("lpad", !!modern);
    const [gk, setGk] = useKept("gk", !!modern);
    const [shaders, setShaders] = useKept("shaders", !!modern);
    SP_REACT.useEffect(() => { if (wants("gk") || (visible && ["setup", "shaders", "presets"].includes(tab)))
        getGpuKeep().then(setGk).catch(() => setGk(null)); }, [visible, tab, needs]);
    SP_REACT.useEffect(() => { if (wants("shaders") || (visible && tab === "shaders"))
        getShaders().then(setShaders).catch(() => setShaders(null)); }, [visible, tab, needs]);
    const [awake, setAwake] = useKept("awake", !!modern);
    SP_REACT.useEffect(() => { if (wants("awake") || (visible && tab === "setup"))
        getKeepAwake().then(setAwake).catch(() => setAwake(null)); }, [visible, tab, needs]);
    SP_REACT.useEffect(() => { if (wants("vram") || (visible && tab === "setup"))
        getVramPatch().then(setVram).catch(() => setVram(null)); }, [visible, tab, needs]);
    const [tr, setTr] = useKept("tr", !!modern);
    const staleChecked = SP_REACT.useRef(false);
    const [s, setS] = useKept("s", !!modern);
    const [scr, setScr] = useKept("scr", !!modern);
    const [msg, setMsg] = SP_REACT.useState("");
    const [busyNow, setBusy] = SP_REACT.useState(false);
    const busy = busyNow && !modern;
    const [pl, setPl] = SP_REACT.useState(null);
    const [off, setOff] = SP_REACT.useState(0);
    const [clk, setClk] = SP_REACT.useState(null);
    const [pt, setPt] = SP_REACT.useState(null); // ASUS XG Mobile power target (W)
    const [xoff, setXoff] = SP_REACT.useState(null);
    const [intro, setIntro] = SP_REACT.useState(null); // XG Mobile intro, once
    const introAsked = SP_REACT.useRef(false); // ASUS XG Mobile core / memory clock offsets (MHz)   // laptop-class GPUs: a GPU clock limit is their power control
    const refresh = async () => {
        try {
            const st = await getStatus();
            keepPage.on = !!st?.ally_xgm;
            setS(st);
            setSu(await getSetup());
            const u = await getUpdate();
            setUp(u);
            setTv(await getTvControl());
            setTrm(await getTvRemote());
            setTpad(await getTouchpad());
            setLpad(await getLegionPad().catch(() => null));
            const a = await getAddons();
            setAd(a);
            setUsb4(a.usb4 ? await getUsb4() : {});
            setGr(await getGameRes());
            setTr(await getTrial());
            setSui(await getSteamUi());
            // the hourly check only counts awake time: after a night of sleep the status is stale, so re-check on open (wall clock)
            if (!staleChecked.current && (!u.checked || Date.now() / 1000 - u.checked > 600)) {
                staleChecked.current = true;
                checkUpdate(false);
            }
        }
        catch (e) {
            setMsg(`status error: ${e}`);
        }
    };
    // the install's brand, for what the new look loads: live picture settings and NVIDIA settings on NVIDIA installs only, as in
    // the classic look; the AMD card and Adrenaline settings on AMD / Intel installs
    const vend = !modern || !su?.installed_version ? "" : su.installed_vendor === "amd" ? "amd" : "nvidia";
    SP_REACT.useEffect(() => { if (wants("lab") && vend === "nvidia")
        getNvLab().then(setLab).catch(() => setLab(null)); if (wants("drv"))
        loadDrv().catch(() => setDrv(null)); }, [visible, needs, vend]);
    // NVIDIA settings: read when Setup or the page opens (they also scan the Steam library for games' own dxvk.conf)
    SP_REACT.useEffect(() => { if ((wants("gfx") && vend === "nvidia") || (visible && (tab === "setup" || tab === "nvidia")))
        getNvidia().then((n) => { setNv(n); if (tab === "setup")
            setNvEdit(null); }).catch(() => setNv(null)); }, [visible, tab, needs, vend]);
    // Adrenaline Settings (AMD / Intel install): read when Setup opens, and every 3 s on the page (the card's live readouts)
    SP_REACT.useEffect(() => {
        const page = (wants("gfx") || wants("card")) && vend === "amd";
        if (!visible || (tab !== "setup" && tab !== "amd" && !page))
            return;
        const f = () => getAmd().then(setAmdS).catch(() => setAmdS(null));
        f();
        if (tab !== "amd" && !page)
            return;
        const g = () => getAmdGame().then(setAgs).catch(() => setAgs(null));
        g();
        const t = setInterval(() => { f(); g(); }, 3000);
        return () => clearInterval(t);
    }, [visible, tab, needs, vend]);
    SP_REACT.useEffect(() => { if (wants("gfx") || (visible && tab === "amd"))
        getProton().then(setPr).catch(() => setPr(null)); }, [visible, tab, needs]);
    SP_REACT.useEffect(() => { if (((wants("live") && vend === "nvidia") || (visible && tab === "nvidia")) && s?.game_mode)
        getLive().then(setLive_).catch(() => setLive_(null)); }, [visible, tab, needs, vend, s?.game_mode]);
    SP_REACT.useEffect(() => { if (visible && tab === "nvidia")
        getProton().then(setPr).catch(() => setPr(null)); }, [visible, tab, needs]);
    // the live status follows the game while the page is open (every 3 s; read-only)
    SP_REACT.useEffect(() => { if (!(wants("gfx") && vend === "nvidia") && (!visible || tab !== "nvidia"))
        return; const f = () => getNvGame().then(setGs).catch(() => setGs(null)); f(); const t = setInterval(f, 3000); return () => clearInterval(t); }, [visible, tab, needs, vend]);
    // DDC/CI reads are slow-ish and some screens dislike polling: read once when details open
    SP_REACT.useEffect(() => { if (wants("details") || (visible && tab === "details"))
        getScreens().then(setScr).catch(() => setScr(null)); }, [visible, tab, needs]);
    SP_REACT.useEffect(() => { if (!visible)
        return; refresh(); const t = setInterval(refresh, su?.busy ? 1000 : 3000); return () => clearInterval(t); }, [visible, su?.busy]);
    // Bazzite: with OpenGamepadUI running, Steam's running-app entry can be OpenGamepadUI itself; there the backend's check decides
    const gameUp = !!(s?.game_running || (!s?.ogui && DFL.Router.MainRunningApp));
    // ROG Ally / XG Mobile (s.ally_xgm, the CLAUDE.md gate): a setting's control stays enabled while it is applied. Disabling the
    // control the controller is on moves Steam's focus to the top of the panel, so after every change the user had to scroll
    // back (SilverplayerX, 0.7.221). A second press while one runs is ignored instead. Everywhere else: as before.
    const keepFocus = !!s?.ally_xgm || !!modern;
    const lock = busy && !keepFocus;
    const running = SP_REACT.useRef(false);
    const run = async (fn) => {
        if (keepFocus && running.current) {
            ui("change ignored: one is still running");
            return;
        }
        running.current = true;
        const t0 = Date.now();
        ui(`change started (page ${keepPage.tab})`);
        setBusy(true);
        try {
            const r = await fn();
            setMsg(r.message);
            if (modern && !r.ok && r.message)
                toaster.toast({ title: appName(), body: r.message });
            ui(`change done in ${Date.now() - t0} ms: ${r.ok ? "ok" : "failed"} ${String(r.message ?? "").slice(0, 120)}`);
        }
        catch (e) {
            setMsg(`${e}`);
            ui(`change error: ${e}`);
        }
        finally {
            running.current = false;
            setBusy(false);
            refresh();
        }
    };
    // the small settings button in a screen's corner: resolution, refresh rate, preferred screen
    const gear = (conn, label, pos = {}) => (SP_JSX.jsx(DFL.DialogButton, { style: { ...pos, width: "32px", minWidth: "32px", height: "32px", padding: 0, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }, disabled: busy, onClick: () => DFL.showModal(SP_JSX.jsx(ScreenSettingsModal, { conn: conn, label: label, game: gameUp, apply: run })), children: SP_JSX.jsx(FaCog, {}) }));
    const nvb = s?.track === "nv-gpu-buddy" || su?.track === "nv-gpu-buddy";
    APP_NAME.v = nvb ? "NV GPU Buddy" : "EGPU Buddy";
    const tel = s?.telemetry ?? {};
    // the card's own range, never a number of ours; not read yet = no slider
    const plMin = Math.ceil(Number(tel["power.min_limit"] ?? NaN)), plMax = Math.floor(Number(tel["power.max_limit"] ?? NaN));
    const plStep = (plMax - plMin) % 5 ? 1 : 5; // the card's highest value stays reachable
    const plNow = pl ?? Math.round(Number(tel["power.limit"] ?? plMax));
    // laptop-class GPUs (ASUS XG Mobile) report the limits as [N/A]: the dock firmware owns the power, nvidia-smi -pl cannot set it
    const plOk = [plMin, plMax, plNow].every(Number.isFinite) && plMax > plMin;
    // ASUS XG Mobile: the cap the GPU really runs at (enforced.power.limit, queried only for it) where power.limit is [N/A]
    const xg = !!s?.dock?.includes("XG Mobile");
    const xgCap = xg && !Number.isFinite(Number(tel["power.limit"])) && Number.isFinite(Number(tel["enforced.power.limit"])) ? Math.round(Number(tel["enforced.power.limit"])) : null;
    // laptop-class GPUs: the clock limit spans 600 MHz to the GPU's own maximum (clocks.max.graphics)
    const clkMax = Math.round(Number(tel["clocks.max.graphics"]) || 0), clkMin = Math.min(600, clkMax);
    // ASUS XG Mobile: power target 40 W to its cap (at the cap = no target), fan mode and lights through egpu-xgm
    const xgTop = Math.round(Number(tel["enforced.power.limit"])) || 115;
    const xgLive = s?.xgm?.live ?? {};
    const ptNow = pt ?? (s?.xgm?.power_target || xgTop);
    const xoffNow = xoff ?? [s?.xgm?.offset?.[0] ?? 0, s?.xgm?.offset?.[1] ?? 0];
    const lightOn = s?.xgm?.light !== false;
    // the XG Mobile intro: the first time the plugin shows the XG Mobile controls, once. Marked shown only when it has played
    // to the end or was tapped away, so closing the panel early shows it again next time
    const introTimer = SP_REACT.useRef(null);
    const endIntro = () => {
        if (introTimer.current)
            clearTimeout(introTimer.current);
        introTimer.current = null;
        setIntro((i) => i && { ...i, fading: true });
        xgmIntroDone().catch(() => { });
        setTimeout(() => setIntro(null), 600);
    };
    SP_REACT.useEffect(() => {
        if (!visible) { // the panel closed before the intro ended: not counted, it plays again the next time
            if (introTimer.current) {
                clearTimeout(introTimer.current);
                introTimer.current = null;
                introAsked.current = false;
                setIntro(null);
            }
            return;
        }
        if (introAsked.current || !s?.present || !s.driver_loaded || !s.dock?.includes("XG Mobile") || !s.xgm || s.xgm.intro_seen_plugin)
            return;
        introAsked.current = true;
        // a distinct URL per play (a media type parameter): Chromium shares one animation timeline per image URL, so a
        // repeat after the panel was closed would start mid-way. Plain data: URLs, like the plugin's other pictures
        xgmIntro().then((d) => {
            if (d) {
                setIntro({ src: d.replace("data:image/webp;", `data:image/webp;play=${Date.now()};`), fading: false });
                introTimer.current = setTimeout(endIntro, 7100);
            }
        }).catch(() => { });
    }, [s, visible]);
    const lightFx = (fx, rgb, speed) => run(() => xgmSet("light-effect", `${fx || s?.xgm?.effect || "static"}:${rgb || s?.xgm?.color || "ff0000"}:${speed || s?.xgm?.speed || "normal"}`));
    const clkNow = clk ?? (Math.round(Number(tel["clock_limit"])) || clkMax); // the applied limit (kept by the helper), else none
    const controlsOk = !!(s?.present && s?.driver_loaded && (s?.on_egpu || nvb));
    // "mounted" for uninstall purposes: the driver is loaded, so /usr cannot be written and the
    // extension cannot be unmerged. Detaching is what clears it.
    const egpuMounted = !!(s?.driver_loaded);
    const tvWakes = !!tv?.enabled && !!tv?.paired.length; // TV control can switch a TV that is off on
    const askUninstall = () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Uninstall ${appName()}?`, bDestructiveWarning: true, strOKButtonText: "Uninstall", strDescription: nvb ? "The system integration is removed and the machine goes back to how it was. The NVIDIA driver the machine had before NV GPU Buddy comes back (on SteamOS: none, it has no NVIDIA driver of its own)."
            : (egpuMounted ? "The eGPU is safely detached first: Game Mode moves to the handheld screen for a few seconds. " : "") + "Then the system integration is removed and the machine goes back to how it was.", onOK: () => run(uninstallSystem) }));
    const WHAT = nvb ? "Installs NVIDIA settings and their game loader, power and clock controls, the Big Art menu fix, the desktop app, and EGPU Buddy's patched NVIDIA driver with its userspace pinned to it. No eGPU parts. Backups are kept." : "Installs the hot-plug scripts, the Game Mode session, the GBM gamescope, the boot policy, the desktop app, the patched hot-unplug driver with the NVIDIA userspace pinned to it, and the kernel parameters. Backups are kept.";
    // Before installing: other eGPU tools that change the same settings (primary GPU, Game Mode session, boot GPU) conflict
    // with EGPU Buddy. Offer to remove them with their own uninstaller; installing alongside them stays possible.
    const withConflictCheck = (next) => {
        getConflicts().then((cs) => {
            if (!cs?.length) {
                next();
                return;
            }
            const rm = cs.filter((c) => c.removable); // a driver built into the system image cannot be removed from here
            const text = cs.map((c) => `${c.name}${c.url ? ` (${c.url})` : ""}: ${c.why}. Found: ${c.evidence.slice(0, 3).join(", ")}`).join("\n\n");
            DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: cs.length > 1 ? "Conflicts found" : `${cs[0].name} found`, bDestructiveWarning: true, strDescription: text + "\n\nRunning EGPU Buddy alongside leads to black screens, a GPU that does not switch, or a driver without the eGPU fixes."
                    + (rm.length ? ` Uninstall ${rm.map((c) => c.name).join(" and ")} now (with ${rm.length > 1 ? "their" : "its"} own uninstaller), then install EGPU Buddy? A reboot is recommended afterwards.` : ""), strOKButtonText: rm.length ? "Uninstall, then continue" : "Continue anyway", strMiddleButtonText: rm.length ? "Keep and continue" : undefined, strCancelButtonText: "Cancel", onOK: () => rm.length ? run(async () => { const r = await removeConflicts(rm.map((c) => c.id)); next(); return r; }) : next(), onMiddleButton: rm.length ? next : undefined }));
        }).catch(next);
    };
    // AMD / Intel: startup settings nobody has agreed to yet are asked about first
    const withKernelAsk = (next) => su?.kernel_choices?.some((c) => c.state === "ask")
        ? DFL.showModal(SP_JSX.jsx(KernelModal, { choices: su.kernel_choices, ok: "Update", then: next })) : next();
    const confirmInstall = (title, go, detachGo) => withKernelAsk(() => withConflictCheck(() => confirmInstallNow(title, go, detachGo)));
    const confirmInstallNow = (title, go, detachGo) => {
        const needAccept = !!(su?.untested && !su.accepted_untested);
        if (detachGo && up?.needs_detach && !needAccept) { // SteamOS with the eGPU in use: the update cannot be written until it is detached
            DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `${title}: the eGPU is in use`, strOKButtonText: "Detach and update", bDestructiveWarning: true, strDescription: "The eGPU is detached first: Game Mode moves to the handheld screen and the monitor loses signal. Leave the cable plugged in. Then the update installs" + (su?.slow_build ? " (a driver rebuild can take 10-20 minutes; keep the charger connected)" : "") + ". When it is done the eGPU is attached again by itself and Game Mode returns to its screen. A notification tells you each step.", onOK: () => run(detachGo) }));
            return;
        }
        const time = ` Expected time: ${su?.expect ?? "several minutes"}.` + (su?.slow_build ? " The driver is built on /home; the system partition is not touched. Keep the charger connected and the eGPU unplugged." : "") + " You can close the menu meanwhile; a notification appears when it is done.";
        const disclaimer = needAccept ? `NOT TESTED ON THIS HARDWARE: ${su.untested.split("\n").join("; ")}. This project was verified on Legion Go 1 and 2 and the ROG Xbox Ally X, with RTX 30 / 50 and RX 6800 XT / RX 9070 XT eGPUs, on CachyOS, SteamOS and Bazzite (TESTED.md). Here it may not work, may leave the screen dark, or may need a reboot to recover. You install and test it at your own risk.\n\n` : "";
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: needAccept ? `${title} (untested hardware)` : title, strDescription: disclaimer + WHAT + (su?.cmdline_missing && !su.cmdline_pending ? ` Startup settings it adds: ${su.cmdline_missing.trim().split(/\s+/).join(", ")}.` : "") + time, strOKButtonText: needAccept ? "I accept the risk" : "Continue", onOK: () => run(async () => { if (needAccept)
                await acceptUntested(); return go(); }) }));
    };
    // setup state comes from the SYSTEM, not from the last run: it is the same after closing the menu, a Decky restart or a reboot
    const driverMissing = !!(su?.slow_build && su.installed_version && su.helpers_present && su.driver_ready === false && !su.driver_building);
    const behind = !!(su?.installed_version && vt(su.installed_version) < vt(su.payload_version));
    const needsInstall = !!(su && !su.unsupported && (!su.helpers_present || !su.installed_version || behind || (!!su.cmdline_missing && !su.cmdline_pending) || driverMissing));
    // offered whenever a newer release exists and setup is complete, including half way through an earlier update (plugin
    // newer than its system files): hiding it there left users with no way forward
    const updateReady = !!(up?.available && vt(up.available) > vt(PLUGIN_VERSION) && (!needsInstall || (behind && !!su?.helpers_present)));
    // First install: which eGPU decides whether the NVIDIA driver is built. A connected eGPU answers it; otherwise ask.
    // Later installs and updates keep the choice made (install.sh remembers it).
    const installFor = (v) => confirmInstall(v === "amd" ? "Install for an AMD / Intel eGPU" : "Install for an NVIDIA eGPU", () => installSystem(false, v));
    const installClick = () => {
        if (su?.installed_version) {
            confirmInstall("Update the system files", () => installSystem(false), () => updateDetached(""));
            return;
        }
        // NV GPU Buddy (experimental): only on a machine egpu-detect sees as a desktop / laptop with a BUILT-IN NVIDIA card, or a
        // desktop with no card yet - never a handheld. Two confirmations; the default way out is the normal eGPU install.
        const m = su?.machine ?? "";
        if (/^(nv-desktop|nv-laptop|pc-no-nv)/.test(m)) {
            const card = m === "pc-no-nv";
            const what = m.startsWith("nv-laptop") ? "a laptop with a built-in NVIDIA card" : card ? "a desktop PC with no NVIDIA card yet" : "a desktop PC with a built-in NVIDIA card";
            DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `This looks like ${what}`, strDescription: `EGPU Buddy has an experimental mode for it, NV GPU Buddy: NVIDIA settings, power and clocks, the Big Art menu fix, screens and keep awake, with no eGPU features. It installs EGPU Buddy's patched NVIDIA driver in place of the system's.${card ? " The driver is installed now, so the card works from its first boot: shut down, fit it, start up." : ""} Not tested on desktop PCs or laptops yet.`, strOKButtonText: "NV GPU Buddy (experimental)", strMiddleButtonText: "Normal eGPU install", strCancelButtonText: "Cancel", onMiddleButton: () => installFor("nvidia"), onOK: () => setTimeout(() => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Confirm: not a handheld", bDestructiveWarning: true, strDescription: "NV GPU Buddy is for desktop PCs and laptops. A handheld with an eGPU needs the normal eGPU install. Is this a desktop PC or a laptop?", strOKButtonText: "Yes, install NV GPU Buddy", strCancelButtonText: "No", onOK: () => confirmInstall("Install NV GPU Buddy", () => installSystem(false, card ? "nv-gpu-buddy-card" : "nv-gpu-buddy")) })), 300) }));
            return;
        }
        // first install: always ask (an eGPU that happens to be plugged in is only mentioned, never decides on its own)
        const bus = su?.egpu_on_bus;
        const seen = bus === "nvidia" ? " An NVIDIA eGPU is connected right now." : (bus === "amd" || bus === "intel") ? ` An ${bus === "amd" ? "AMD" : "Intel"} eGPU is connected right now.` : "";
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Which GPU type will you use?", strDescription: `NVIDIA: builds the NVIDIA driver (several minutes). AMD / Intel: no driver build (beta).${seen} The eGPU does not need to be plugged in. You can switch later in Setup & updates.`, strOKButtonText: "NVIDIA", strMiddleButtonText: "AMD / Intel (beta)", strCancelButtonText: "Cancel", onOK: () => installFor("nvidia"), onMiddleButton: () => installFor("amd") }));
    };
    const noticeRows = (offer = true) => {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [su?.unsupported && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ff6b6b" }, children: su.unsupported }) }), su?.gamescope_carrying && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", padding: "6px", borderRadius: "4px", background: "rgba(255, 196, 0, 0.12)" }, children: [SP_JSX.jsx("b", { children: "SteamOS changed its Game Mode (update or channel switch)." }), " EGPU Buddy is carrying its Game Mode fixes over to gamescope ", su.gamescope_carrying.to, su.gamescope_carrying.started ? ` (started ${Math.max(0, Math.round((Date.now() / 1000 - su.gamescope_carrying.started) / 60))} min ago, about 10-15 min` : " (about 10-15 min", su.gamescope_carrying.try && su.gamescope_carrying.try !== "1" ? `, try ${su.gamescope_carrying.try} of 3` : "", "). Game Mode keeps working meanwhile. Please wait for it: keep the device on and plugged in, and do not update SteamOS or switch its channel again until it says it is done."] }) })), su?.driver_building && !su.busy && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: su.driver_building.includes("prebuild") ? "A SteamOS update is ready: EGPU Buddy is preparing the eGPU driver for it. Restart once it says it is done." : "SteamOS changed the kernel: EGPU Buddy is building the eGPU driver for it in the background (a few minutes). The eGPU works again by itself when it is done; nothing to install." }) })), needsInstall && su && !su.busy && su.rc !== 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: su.installed_version && !su.helpers_present ? "System files are missing (OS update)." : behind ? `Plugin ${su.payload_version} is in; its system files finish installing by themselves (after any running game is closed), or press Update system integration.` : driverMissing ? "The NVIDIA driver is not installed. Keep the eGPU unplugged." : su.installed_version ? "Setup is incomplete." : "Not installed yet. Install asks which GPU type you use: NVIDIA, or AMD / Intel (beta)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy, onClick: () => installClick(), children: behind && su.helpers_present ? "Update system integration" : su.installed_version ? "Repair system integration" : "Install system integration" }) })] })), offer && updateReady && !su?.busy && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Version ", up.available, " is available."] }) }), offer && updateReady && !su?.busy && SP_JSX.jsx(ReleaseNotes, { label: `What's new in ${up.available}` }), offer && updateReady && !su?.busy && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: busy || gameUp, onClick: () => up?.needs_detach ? confirmInstall(`Update to ${up.available}`, () => updateInPlace(up.available), () => updateDetached(up.available)) : withKernelAsk(() => run(() => updateInPlace(up.available))), children: ["Update to ", up.available] }) }), up?.state && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: up.state.includes("failed") ? "#ff6b6b" : undefined, opacity: up.state.includes("failed") ? 1 : 0.8 }, children: up.state }) }), su?.busy && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(Progress, { pct: su.progress, title: (su.step.startsWith("update") || up?.state.startsWith("installing")) ? "Updating" : "Installing", step: su.step, started: su.started, expect: su.expect }) }), su && !su.busy && su.rc === 0 && (SP_JSX.jsx(SP_JSX.Fragment, { children: su.needs_reboot ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: su.egpu_on_bus
                                        ? "Installed. One reboot activates the kernel parameters \u2014 the eGPU can stay plugged in."
                                        : "Installed. One reboot activates the kernel parameters. DO NOT CONNECT THE eGPU UNTIL AFTER THAT REBOOT \u2014 the protections that stop a cable event resetting the machine are kernel parameters, and they are not active yet." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => run(rebootSystem), children: "Reboot the system" }) })] })) : (SP_JSX.jsx(SP_JSX.Fragment, { children: su.gm_restart ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Installed. A few changed files are only read when Game Mode starts: they apply at the next start, or restart it now." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || gameUp, onClick: () => run(restartGamemode), children: "Restart Game Mode now" }) })] })) : SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Installed. Nothing else to do." }) }) })) })), su && !su.busy && su.cmdline_pending && su.rc !== 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Reboot to activate the kernel parameters (eGPU unplugged)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || gameUp, onClick: () => run(rebootSystem), children: "Reboot the system" }) })] })), su && !su.unsupported && !su.busy && su.rc !== null && su.rc !== 0 && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ff6b6b" }, children: su.setup_error || (su.rc === 21 ? (nvb ? "The NVIDIA card is in use, so the update is staged: it installs by itself at the next reboot." : "Nothing was changed: the eGPU driver is in use. Safe Detach, unplug the eGPU, then try again.") : su.rc === 20 ? "Everything is installed except the NVIDIA driver, which could not be built. Keep the eGPU unplugged, check the internet connection and press Repair. Details: Show setup & updates." : `Install failed (rc ${su.rc}). Log: /tmp/egpu-buddy-setup.log`) }) })] }));
    };
    const reportRows = () => {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: async () => { setReport(null); setShare(null); try {
                            setReport(await makeReport());
                        }
                        catch {
                            setMsg("Could not make the report.");
                        } }, children: "Save support report to Desktop" }) }), report && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["Scan with your phone to open a new GitHub issue with the report summary filled in. The full report is saved as ", SP_JSX.jsx("b", { children: report.file }), ": attach it to the issue."] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { width: "240px", margin: "0 auto", background: "#fff", borderRadius: "4px" }, dangerouslySetInnerHTML: { __html: qrSvg(report.url) } }) }), SP_JSX.jsx(Row, { k: "Code", v: report.code }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: async () => { try {
                                    setShare(await shareReport(report.code));
                                }
                                catch {
                                    setShare({ ok: false, message: "Could not share the report." });
                                } }, children: "Send full report to phone" }) }), share && !share.ok && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: share.message }) }), share?.ok && share.url && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["Phone on the same Wi-Fi: scan to download the full report, then attach it to the issue or send it on Discord. The link works for ", share.minutes, " minutes, for this file only."] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { width: "240px", margin: "0 auto", background: "#fff", borderRadius: "4px" }, dangerouslySetInnerHTML: { __html: qrSvg(share.url) } }) })] }))] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "11px", opacity: 0.75 }, children: [nvb ? "One file with everything NV GPU Buddy logs (versions, GPU, screens, Game Mode, NVIDIA settings and the system log), saved in the Desktop folder. Also in Desktop Mode: \"Support report\" in the NV GPU Buddy app." : "One file with everything EGPU Buddy logs (versions, GPU and link, screens, Game Mode, attach, Safe Detach, driver trial and the system log), saved in the Desktop folder. Also in Desktop Mode: \"Support report\" in the EGPU Buddy app.", " No serial numbers, Wi-Fi names, IP addresses or user names."] }) })] }));
    };
    const xgRows = () => {
        if (!s)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [intro && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("img", { src: intro.src, onClick: endIntro, style: { width: "100%", display: "block", borderRadius: "4px", transition: "opacity 0.6s", opacity: intro.fading ? 0 : 1 } }) })), !plOk && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["NVIDIA does not let the driver set this GPU's power limit (its cap is ", xgTop, " W). A power target below it makes EGPU Buddy hold the GPU there by limiting its clock", xgLive.target && xgLive.cap ? ` (now ${xgLive.cap} MHz)` : "", "."] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: ptNow >= xgTop ? "Power target: none" : "Power target (W)", value: ptNow, min: 40, max: xgTop, step: 5, showValue: true, onChange: setPt }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || (!keepFocus && pt === null), onClick: () => { if (keepFocus && pt === null)
                                    return; const w = ptNow >= xgTop ? 0 : ptNow; setPt(null); run(() => xgmPower(w)); }, children: "Apply power target" }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Fan mode", selectedOption: s.xgm?.fan ?? "auto", disabled: lock, rgOptions: [["auto", "Auto (the XG Mobile's own)"], ["quiet", "Quiet"], ["balanced", "Balanced"], ["performance", "Performance"], ["max", "Max"],
                            ...(s.xgm?.curve ? [["custom", "Custom (made in the desktop app)"]] : [])].map(([data, label]) => ({ data, label })), onChange: (o) => run(() => xgmFan(String(o.data))) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Lights", checked: lightOn, disabled: lock, onChange: (v) => run(() => xgmLight(v)) }) }), lightOn && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Light effect", selectedOption: s.xgm?.effect ?? "static", disabled: lock, rgOptions: [["static", "Static"], ["breathe", "Breathe"], ["cycle", "Color cycle"], ["rainbow", "Rainbow"], ["strobe", "Strobe"]].map(([data, label]) => ({ data, label })), onChange: (o) => lightFx(String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Light color", selectedOption: s.xgm?.color ?? "ff0000", disabled: lock, rgOptions: XGM_COLORS.map(([data, label]) => ({ data, label })), onChange: (o) => lightFx("", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Light speed", selectedOption: s.xgm?.speed ?? "normal", disabled: lock, rgOptions: [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]].map(([data, label]) => ({ data, label })), onChange: (o) => lightFx("", "", String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Light brightness", value: s.xgm?.brightness ?? 3, min: 0, max: 3, step: 1, notchCount: 4, notchTicksVisible: true, showValue: true, disabled: lock, onChange: (v) => run(() => xgmSet("brightness", String(v))) }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Core clock offset (MHz)", value: xoffNow[0], min: -300, max: 300, step: 15, showValue: true, onChange: (v) => setXoff([v, xoffNow[1]]) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Memory clock offset (MHz)", value: xoffNow[1], min: -1e3, max: 1500, step: 50, showValue: true, onChange: (v) => setXoff([xoffNow[0], v]) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || (!keepFocus && xoff === null), onClick: () => { if (keepFocus && xoff === null)
                            return; const [c, m] = xoffNow; setXoff(null); run(() => xgmSet("offset", `${c}:${m}`)); }, children: "Apply clock offsets" }) }), !controlsOk && msg && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: msg }) })] }));
    };
    const powerRows = () => (SP_JSX.jsx(SP_JSX.Fragment, { children: !s?.present ? null : controlsOk ? (SP_JSX.jsxs(DFL.PanelSection, { title: "Power controls", children: [plOk ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Power limit (W)", value: plNow, min: plMin, max: plMax, step: plStep, showValue: true, onChange: setPl }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || (!keepFocus && pl === null), onClick: () => (keepFocus && pl === null) ? undefined : run(() => setPowerLimit(plNow)), children: "Apply power limit" }) })] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [!xg && tel.name && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["This GPU does not take a power limit from the driver (a laptop-class GPU, as in an ASUS XG Mobile): the dock sets its power", xgCap !== null ? ` (cap now ${xgCap} W${Number.isFinite(plMax) ? `, at most ${Math.round(plMax)} W` : ""})` : "", ". Limit its clock instead to lower power and heat."] }) }), !xg && clkMax > 0 && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Max GPU clock (MHz)", value: clkNow, min: clkMin, max: clkMax, step: 15, showValue: true, onChange: setClk }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || (!keepFocus && clk === null), onClick: () => (keepFocus && clk === null) ? undefined : run(() => setClockLimit(clkNow)), children: "Apply clock limit" }) })] }))] })), !xg && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Core clock offset (MHz)", value: off, min: -300, max: 300, step: 15, showValue: true, onChange: setOff }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => setCoreOffset(off)), children: "Apply offset" }) })] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => { setOff(0); setPl(null); setClk(null); setPt(null); setXoff(null); run(resetClocks); }, children: "Reset clocks" }) }), msg && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: msg }) })] })) : (SP_JSX.jsx(DFL.PanelSection, { title: "Power controls", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: nvb ? "Available when the NVIDIA driver is loaded." : "Available when Game Mode runs on the eGPU. On the handheld GPU, Game Mode's own performance menu applies." }) }) })) }));
    const shaderRows = () => {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Per game: shared (both GPUs use it), handheld (AMD) and eGPU (NVIDIA). Deleting is safe: Steam builds them again, which takes time at the next start.", shaders?.game_running ? " Exit the game to delete." : ""] }) }), !shaders && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: DFL.staticClasses.Text, children: "Reading\u2026" }) }), shaders && !shaders.games.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: DFL.staticClasses.Text, children: "No shader caches." }) }), shaders?.games.map((g) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { layout: "below", label: `${g.name} · ${mb(g.shared + g.amd + g.nvidia)}`, disabled: busy || shaders.game_running, description: `Shared ${mb(g.shared)} · handheld ${mb(g.amd)} · eGPU ${mb(g.nvidia)}`, selectedOption: "keep", rgOptions: [{ data: "keep", label: "Keep" }, { data: "amd", label: "Delete handheld (AMD)" }, { data: "nvidia", label: "Delete eGPU (NVIDIA)" },
                            { data: "shared", label: "Delete shared" }, { data: "all", label: "Delete all for this game" }], onChange: (o) => {
                            if (o.data === "keep")
                                return;
                            DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Delete shaders: ${g.name}`, strDescription: `${o.label}. Steam builds them again at the next start.`, onOK: () => run(async () => { const r = await deleteShaders(g.appid, o.data); setShaders(await getShaders()); return r; }) }));
                        } }) }, g.appid))] }));
    };
    const presetRows = () => {
        if (!gk?.available)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Pick a game's settings file (graphics or video settings, often in its Proton prefix under compatdata). Never pick save files. At each switch the file is saved for the GPU you leave and the copy for the GPU you use is put back; the first time there is no copy, so the file stays as it is." }) }), gk.presets.map((x) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: busy, description: x.path, onClick: () => run(async () => { const r = await removePreset(x.appid, x.path); setGk(await getGpuKeep()); return r; }), children: [x.name, ": remove"] }) }, x.appid + x.path)), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy, onClick: async () => {
                            try {
                                const f = await openFilePicker(0 /* FileSelectionType.FILE */, gk.start, true, true);
                                run(async () => { const r = await addPreset(f.realpath || f.path); setGk(await getGpuKeep()); return r; });
                            }
                            catch { /* picker closed */ }
                        }, children: "Add a settings file" }) })] }));
    };
    const labRows = () => {
        if (!lab)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Experiments, off by default, separate from the settings above (those always win). Games only; no driver, Proton or game file is changed. Turning this off removes every experiment." }) }), lab.report.map((l, i) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["\u2022 ", l] }) }, "r" + i)), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Advanced Tinkering", checked: lab.master, disabled: lock, onChange: (v) => run(async () => { const r = await setNvLab("master", v); setLab(await getNvLab()); return r; }) }) }), lab.master && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Per game (optional)", description: "Off: the switches below apply to every game. On: pick a game and give it switches of its own, on top of the all-games ones.", checked: labScope !== "" || perGame, onChange: (v) => { setPerGame(v); if (!v)
                            setLabScope(""); } }) }), lab.master && (perGame || labScope !== "") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Apply to", disabled: lock, selectedOption: labScope, rgOptions: [{ data: "", label: "All games" }, ...(lab.games ?? []).map(([id, name]) => ({ data: id, label: name + (lab.per_game?.[id]?.length ? " •" : "") }))], onChange: (o) => setLabScope(String(o.data)) }) }), lab.master && lab.labs.map((x) => {
                    const on = labScope ? !!lab.per_game?.[labScope]?.includes(x.key) : x.on;
                    return SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: x.label + " · needs testing", checked: on, disabled: lock || (!!x.why_not && !on), description: (x.why_not ? `Not on this setup: ${x.why_not}. ` : "") + x.desc + (labScope ? " This game only, added to the all-games ones." : "") + " Applies at the next game launch.", onChange: (v) => run(async () => { const r = labScope ? await nvLabCmd(["game", labScope, x.key, v ? "on" : "off"]) : await setNvLab(x.key, v); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; }) }) }, x.key);
                })] }));
    };
    const labScreenRows = () => {
        if (!lab)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "13px", fontWeight: 600 }, children: "Screens (read only)" }) }), (lab.displays ?? []).map((d, i) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: d }) }, "d" + i))] }));
    };
    const undervoltRows = () => {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "13px", fontWeight: 600 }, children: "Undervolt (experimental)" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "A positive core offset with a lower top clock: the GPU reaches the same clock at a lower voltage, so less power and heat for the same FPS. Start small (+60 MHz, top clock about 150 MHz under its maximum), record a game in Performance Lab before and after, and raise step by step; a game that crashes or shows artefacts means one step back. Not kept: a restart, Safe Detach or \"Reset clocks\" (Power controls) clears it." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Core clock offset (MHz)", value: off, min: 0, max: 300, step: 15, showValue: true, onChange: setOff }) }), clkMax > 0 && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Top GPU clock (MHz)", value: clkNow, min: Math.max(clkMin, clkMax - 900), max: clkMax, step: 15, showValue: true, onChange: setClk }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || clkMax <= 0, onClick: () => run(async () => {
                            const a = await setCoreOffset(off);
                            if (!a.ok)
                                return a;
                            const b = await setClockLimit(clkNow);
                            return { ok: b.ok, message: b.ok ? `Undervolt: core +${off} MHz, top clock ${clkNow} MHz (until restart or Reset clocks)` : b.message };
                        }), children: "Apply undervolt" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => { setOff(0); setClk(null); run(resetClocks); }, children: "Undo (reset clocks)" }) }), clkMax <= 0 && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.7 }, children: "Needs the eGPU attached (its top clock is read from the driver)." }) })] }));
    };
    const perfRows = () => {
        if (!lab)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "13px", fontWeight: 600 }, children: "Performance Lab" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Records the next game you start for 60 s with MangoHud's log (no overlay): average FPS, 1% low, frame time, GPU load, clock, power, temperature. Change one thing, record again, compare." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await nvLabCmd(["perf", lab.perf?.armed ? "cancel" : "arm"]); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; }), children: lab.perf?.armed ? "Cancel the recording" : "Record the next game (60 s, from 90 s after it starts)" }) }), (lab.perf?.runs ?? []).map((x, i) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: [SP_JSX.jsx("b", { children: x.game }), " \u00B7 ", x.when, SP_JSX.jsx("br", {}), x.fps, " FPS avg \u00B7 1% low ", x.low1, " \u00B7 99% frame time ", x.p99_ms, " ms", x.gpu_load != null ? ` · GPU ${x.gpu_load}% ${x.clock ?? "?"} MHz ${x.power ?? "?"} W ${x.temp ?? "?"} °C` : "", (x.findings ?? []).map((f, j) => SP_JSX.jsxs("div", { style: { marginTop: "4px" }, children: [SP_JSX.jsxs("span", { style: { color: f.level === "problem" ? "#ff8a65" : f.level === "limit" ? "#f0b429" : "#81c784" }, children: [f.level === "problem" ? "⚠" : f.level === "limit" ? "◆" : "✓", " ", f.text] }), f.hint ? SP_JSX.jsx("div", { style: { opacity: 0.7 }, children: f.hint }) : null] }, j)), x.measured === false && SP_JSX.jsx("div", { style: { opacity: 0.6 }, children: "(recorded before the GPU sampler: frame times only)" })] }) }, "p" + i)), !!lab.perf?.runs?.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await nvLabCmd(["perf", "clear"]); setLab(await getNvLab()); return { ok: r.ok, message: r.message ?? "" }; }), children: "Delete the recordings" }) })] }));
    };
    const driverLabRows = () => {
        if (!drv)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Carries EGPU Buddy's driver patches (made for ", drv.baseline || "?", ") over to a newer NVIDIA release with no AI and no person: each patch applies exactly, or is merged, or is placed by a pre-written rule for what it means; anything else is flagged, never guessed. Then a check of the code that runs when the eGPU is removed", drv.can_build ? ", optionally a build against this kernel" : "", ". Nothing is installed. A = ready to try, B = needs a review by hand, C = blocked."] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || drv.proof_state === "running", onClick: () => run(async () => { const r = await nvLabCmd(["driver", "proof"]); setTimeout(loadDrv, 15000); return { ok: r.ok, message: r.message ?? "" }; }), children: drv.proof_state === "running" ? "Replaying the last driver update…" : "Replay the last driver update (proof)" }) }), drv.proof && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: drv.proof.error ? `Proof failed: ${drv.proof.error}` : SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs("b", { children: [drv.proof.from, " \u2192 ", drv.proof.to, ": ", drv.proof.automatic, " of ", drv.proof.total, " steps without a person"] }), drv.proof.same_code_as_hand_port ? "; the result is the same code as the hand-made port." : `; differs from the hand-made port in ${drv.proof.differences?.length ?? "?"} files.`, SP_JSX.jsx("div", { style: { opacity: 0.75 }, children: drvMethods(drv.proof.patches) })] }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Check new NVIDIA releases by itself", description: "Daily: every new release is carried over, checked and built as above; the result is kept here, in the support report and as the beta in Setup & updates. Never installs.", checked: !!drv.watch, disabled: lock, onChange: (v) => run(async () => { const r = await nvLabCmd(["driver", "watch", v ? "on" : "off"]); await loadDrv(); return { ok: r.ok, message: r.message ?? "" }; }) }) }), !!drv.history?.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: drv.history.slice(-5).reverse().map((h, i) => SP_JSX.jsxs("div", { children: [new Date(h.t * 1000).toLocaleDateString(), " \u00B7 ", h.version, ": class ", h.class, " (", h.by === "watch" ? "by itself" : "checked", ")"] }, i)) }) }), drv.error && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["Could not list NVIDIA releases: ", drv.error] }) }), !drv.error && !drv.versions?.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["No NVIDIA release newer than ", drv.baseline, " yet."] }) }), !!drv.versions?.length && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "NVIDIA release", rgOptions: drv.versions.map((v) => ({ data: v, label: v })), selectedOption: drvPick || drv.versions[0], onChange: (o) => setDrvPick(String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || drv.state === "running", onClick: () => run(async () => { const r = await nvLabCmd(["driver", "check", drvPick || drv.versions[0]]); setTimeout(loadDrv, 2000); return { ok: r.ok, message: r.message ?? "" }; }), children: "Check (about 50 MB download)" }) }), drv.can_build && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || drv.state === "running", onClick: () => run(async () => { const r = await nvLabCmd(["driver", "check", drvPick || drv.versions[0], "--build"]); setTimeout(loadDrv, 2000); return { ok: r.ok, message: r.message ?? "" }; }), children: "Check and build (a few minutes, busy CPU)" }) })] }), drv.state === "running" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: ["Checking ", drv.version, ": ", drv.step, "\u2026 ", SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: loadDrv, children: "Refresh" })] }) }), drv.state === "done" && drv.report && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: [SP_JSX.jsxs("b", { children: [drv.version, ": class ", drv.report.class] }), " \u00B7 ", drv.report.summary, SP_JSX.jsx("div", { style: { opacity: 0.75 }, children: drvMethods(drv.report.patches) }), drv.report.patches.filter((x) => x.why?.length).map((x, i) => SP_JSX.jsxs("div", { style: { opacity: 0.8 }, children: [x.patch.slice(0, 3), ": ", x.why.join("; ")] }, "w" + i)), drv.report.audit.map((x, i) => SP_JSX.jsxs("div", { style: { opacity: 0.8 }, children: [x.file, ": ", x.new.length, " new, ", x.gone.length, " gone"] }, i))] }) }), drv.state === "done" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await nvLabCmd(["driver", "discard"]); await loadDrv(); return { ok: r.ok, message: r.message ?? "" }; }), children: "Clear the Driver Lab" }) }), drv.can_build && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Driver trial: the driver in use rebuilt with any lab patches (none yet = an identical rebuild, a rehearsal of the whole path), installed with the same Safe Detach, attach, health check and automatic return as a driver switch. About 10-20 minutes; the eGPU is detached meanwhile. It is never recorded as the driver to use: a reinstall brings the normal build." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Start a Driver Lab trial?", strDescription: "Safe Detach, rebuild of the driver in use (10-20 minutes), attach and health check. If the eGPU does not come up, the normal build is put back by itself, also after a restart. Close any game first.", strOKButtonText: "Start the trial", bDestructiveWarning: true, onOK: () => run(() => driverLabTrial(true)) })), children: "Start a driver trial" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => driverLabTrial(false)), children: "Return to the normal driver build" }) })] })] }));
    };
    const modRows = () => {
        return (SP_JSX.jsx(SP_JSX.Fragment, { children: mm?.available && (() => {
                const others = mm.plugins.filter((p) => !p.disabled).length;
                return SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Mod Maniac diagnostic help", checked: mm.on, disabled: busy, description: mm.on ? `On: ${mm.disabled_by_us.length} other plugin(s) are switched off for testing. Turn off to bring exactly those back.` : "For heavily modded setups: switches every other Decky plugin off for a clean test and lists what to try for the mods and Proton builds found. Nothing is uninstalled.", onChange: (v) => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: v ? "Switch the other plugins off?" : "Switch the plugins back on?", strDescription: v ? `${others} other Decky plugin(s) are switched off (Decky's own "disable", nothing is removed) and Decky restarts: this menu closes for a few seconds. Plugins you had off already stay off. Turning this off brings back exactly the ones it switched off.` : `${mm.disabled_by_us.length} plugin(s) come back and Decky restarts: this menu closes for a few seconds.`, strOKButtonText: v ? "Switch them off" : "Switch them on", onOK: () => run(async () => { const r = await setModManiac(v); return r; }) })) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Silver Player rank", checked: !!mm.silver, description: "Just for fun, named after the tester who brought 18 plugins and 25 tweaks to one bug hunt. Counts every mod found and gives this setup a rank. Changes nothing.", onChange: async (v) => { await setAddon("silver", v); setMm(await getModManiac()); } }) }), mm.silver && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", padding: "8px 10px", borderRadius: "6px", background: "rgba(192,192,192,0.12)", border: "1px solid rgba(192,192,192,0.35)" }, children: [SP_JSX.jsxs("div", { style: { fontWeight: 700, fontSize: "14px", color: mm.rank === "Silver Player" ? "#d8dde3" : undefined }, children: [mm.rank === "Silver Player" ? "\u{1F948} " : "", mm.rank, " \u00B7 ", mm.count, " mods"] }), SP_JSX.jsxs("div", { style: { opacity: 0.8 }, children: [mm.parts?.plugins ?? 0, " plugins \u00B7 ", mm.parts?.proton ?? 0, " Proton builds \u00B7 ", mm.parts?.launch ?? 0, " launch commands \u00B7 ", mm.parts?.system ?? 0, " system changes"] }), SP_JSX.jsx("div", { style: { opacity: 0.7, marginTop: "2px" }, children: mm.rank === "Silver Player" ? "Top rank (16 or more). Respect. Also: a lot of suspects when something breaks." : mm.rank === "Mod Maniac" ? "6 to 15 mods. Silver Player starts at 16." : mm.rank === "Tinkerer" ? "1 to 5 mods. Mod Maniac starts at 6." : "Nothing but EGPU Buddy. Easy to diagnose." })] }) }), mm.on && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.85 }, children: ["Test now: does the problem still happen with the plugins off? Then send a support report (Details). Plugins switched off: ", mm.disabled_by_us.join(", ") || "none", "."] }) }), mm.advice.map((a, i) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px" }, children: [SP_JSX.jsx("div", { style: { fontWeight: 600, color: a.level === "test" ? "#f0b429" : undefined }, children: a.title }), SP_JSX.jsx("div", { style: { opacity: 0.8 }, children: a.detail })] }) }, i))] })] });
            })() }));
    };
    const vramRows = () => {
        return (SP_JSX.jsx(SP_JSX.Fragment, { children: vram?.available && (() => {
                // chosen vs built vs running: the choice changes nothing until the driver is rebuilt, and a loaded module never changes
                const want = vram.on, built = vram.built === "applied", rb = vram.rebuild;
                const st = rb === "running" ? "Driver rebuild running…"
                    : rb === "failed" ? "The driver rebuild failed: see /var/log/egpu-driver-rebuild.log."
                        : vram.built.startsWith("skipped") ? `Not applied: ${vram.built.replace(/^skipped: /, "")}.`
                            : want && built ? (vram.active ? "Active now." : "Built into the installed driver: used the next time the eGPU is plugged in, or after a restart.")
                                : want ? "Pending: rebuild the driver to apply it."
                                    : built ? (vram.active ? "Turned off, still in the running driver: rebuild the driver to remove it." : "Turned off: rebuild the driver to remove it.")
                                        : "";
                return SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Test patch for vram", checked: want, disabled: busy || rb === "running", description: `Off by default. Experimental memory-mapping stability fix for the NVIDIA driver (NVIDIA's open pull request #1542, not merged by NVIDIA yet): when the driver fails to add a memory mapping, it no longer damages its own table, which can freeze the screen or crash when a game exits. Meant for testing VRAM tools such as xmem; it is not a performance boost and does not change how memory is used. Needs a driver rebuild (10-20 minutes).${st ? " " + st : ""}`, onChange: (v) => run(async () => { const r = await setVramPatch(v); setVram(await getVramPatch()); return r; }) }) }), want !== built && rb !== "running" && !vram.built.startsWith("skipped") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !vram.version_ok, onClick: () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Rebuild the NVIDIA driver?", strDescription: `The NVIDIA driver ${vram.driver} is built again on this device ${want ? "with" : "without"} the test patch for vram (10-20 minutes, keep the charger in; games keep running on the current driver). The new driver is used the next time the eGPU is plugged in, or after a restart.`, strOKButtonText: "Rebuild now", strCancelButtonText: "Later", onOK: () => run(async () => { const x = await rebuildDriver(); setVram(await getVramPatch()); return x; }) })), children: vram.version_ok ? "Rebuild the NVIDIA driver" : `Update the driver to ${vram.driver} first` }) })] });
            })() }));
    };
    const askAttach = () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Attach the eGPU", strDescription: "Game Mode restarts on the eGPU display: the screen goes dark for a few seconds. When it is back, reopen this menu to see the result.", strOKButtonText: "Attach", onOK: () => run(() => attach(false)) }));
    const askDetach = () => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Safe Detach", strDescription: "Game Mode moves to the handheld screen and the eGPU is removed from the bus: the screen goes dark for a few seconds and the monitor loses signal. Do not unplug yet. When the handheld screen is back, reopen this menu: it says when it is safe to unplug the cable.", strOKButtonText: "Detach", bDestructiveWarning: true, onOK: () => run(safeDetach) }));
    const askScreen = (t) => DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Show Game Mode on ${t.label}`, strDescription: `${t.detail}\n\nGame Mode restarts on that screen (the current one goes dark for a few seconds). Switch back the same way.`, strOKButtonText: "Switch", onOK: () => run(() => setGameScreen(t.name)) }));
    const askBeta = () => tr && DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Try beta driver ${tr.beta_ready}`, strDescription: `Beta, not tested by EGPU Buddy: NVIDIA's newest driver ${tr.beta_ready} with EGPU Buddy's patches, carried over by the Driver Lab.${tr.beta_dev ? " It is NVIDIA's developer beta: it can miss fixes the main driver has." : ""} The eGPU is safely detached, the driver is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed while building), then the eGPU is attached with it and checked. If it does not come up, the driver you are on now comes back by itself. You can go back to the main driver ${tr.main} at any time.`, strOKButtonText: "Try it", bDestructiveWarning: true, onOK: () => run(startBeta) }));
    const askMain = () => tr && DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Switch to driver ${tr.main}`, strDescription: `The eGPU is safely detached, the NVIDIA driver ${tr.main} is downloaded from NVIDIA (about 530 MB) and built on this device (10-20 minutes, about 6 GB free space needed while building), then the eGPU is attached with it and checked. If it does not come up, the driver you are on now (${tr.main_update ? tr.installed : tr.current === "fallback" ? tr.fallback : tr.old}) is put back and attached again by itself. If the machine resets or hangs during the switch, it is put back at the next boot, before the eGPU is used. Keep the charger and the eGPU connected. Everything is logged to /var/log/egpu-driver-trial.log.`, strOKButtonText: "Switch now", bDestructiveWarning: true, onOK: () => run(startTrial) }));
    const askBack = () => {
        if (!tr)
            return;
        const back = tr.back;
        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Return to ${back}`, strDescription: `The eGPU is safely detached, the driver ${back} is put back (offline, a few minutes) and the eGPU is attached again.${tr.current === "gtx10" ? " A GTX 10 series card does not run on it: connect the other card afterwards." : ""}`, strOKButtonText: "Return", onOK: () => run(revertTrial) }));
    };
    const setNvCec = (v) => run(async () => {
        const r = await setTvOption("nvidia_dp_cec", v);
        setTrm(await getTvRemote());
        // a driver built before the CEC patch: offer to build it again now (the patch is in every build from now on)
        if (v && !trm?.nv_cec?.supported && trm?.nv_cec?.rebuild !== "running") {
            DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: "Rebuild the NVIDIA driver with CEC?", strDescription: "Your patched NVIDIA driver was built before CEC support was added. EGPU Buddy can build it again now with CEC (10-20 minutes, keep the charger in; games keep running on the current driver). The new driver is used the next time the eGPU is plugged in, or after a restart.", strOKButtonText: "Rebuild now", strCancelButtonText: "Later", onOK: () => run(async () => { const x = await rebuildDriver(); setTrm(await getTvRemote()); return x; }) }));
        }
        return r;
    });
    const nvCur = nvEdit ?? nv?.settings ?? {};
    // every pick saves at once: a pick waiting for Apply was lost when the menu closed
    const saveNv = (n) => {
        setNvEdit(n);
        run(async () => {
            const r = await setNvidia(n);
            if (r.ok) {
                setNv(await getNvidia());
                setNvEdit(null);
                return { gear, ok: true, message: "Saved: games get it at their next launch (a running game keeps its settings until restarted)." };
            }
            return r;
        });
    };
    const amdCur = amdEdit ?? amd?.settings ?? {};
    // every pick saves at once: a pick waiting for Apply was lost when the menu closed
    const saveAmd = (n) => { setAmdEdit(n); run(async () => { const r = await setAmd(n); if (r.ok) {
        setAmdEdit(null);
        setAmdS(await getAmd());
    } return r; }); };
    const amdOnce = !!(amd?.game_mode && amd.loader !== "loaded" && amd.enabled); // saved, but Steam started without the loader
    const amdCard = amd?.card ?? {}, c = amdCard;
    const amdCaps = c.cap_min != null && c.cap_max != null && c.cap_max > c.cap_min
        ? Array.from(new Set([...Array.from({ length: 11 }, (_, i) => Math.round((c.cap_min + (c.cap_max - c.cap_min) * i / 10) / 5) * 5), c.cap_default ?? c.cap_max, c.cap ?? c.cap_max]))
            .filter((w) => w >= c.cap_min && w <= c.cap_max).sort((a, b) => a - b) : [];
    const gmRow = () => {
        return (SP_JSX.jsx(SP_JSX.Fragment, { children: s?.gm_status?.state && s.gm_status.state !== "ATTACHED" && s.gm_status.state !== "IDLE" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "13px", fontWeight: 600, color: s.gm_status.state === "SAFE_COMPLETE" || s.gm_status.state === "DETACHED" ? "#4caf50" : s.gm_status.state.includes("DO_NOT") || s.gm_status.state === "FAILED" ? "#ff6b6b" : "#f0b429" }, children: s.gm_status.state === "SAFE_COMPLETE" || s.gm_status.state === "DETACHED" ? "Safe to unplug the cable." : s.gm_status.message }) }) }));
    };
    const resultRows = () => {
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [tr?.message && (tr.running || tr.state === "reverted" || tr.state === "failed") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", color: tr.state === "failed" ? "#ff6b6b" : "#f0b429" }, children: ["NVIDIA driver: ", tr.message] }) }), msg && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: msg }) }), su?.step && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85 }, children: su.step }) }), su?.busy === false && su?.rc === 0 && !su?.installed_version &&
                    SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#4caf50" }, children: "Uninstalled. The machine is back to how it was." }) })] }));
    };
    const nvExtraRows = () => {
        if (!nv)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [nvCur.low_latency === "ultra" && pr && !pr.ready && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.85 }, children: ["Ultra needs Proton 10, GE-Proton 10 or Proton Experimental (installed now: ", pr.tools.map((t) => t.name).join(", ") || "none found", "). ", pr.install?.message ?? ""] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || pr.install?.state === "running", onClick: () => run(async () => { const r = await installProton(); setTimeout(async () => setPr(await getProton()), 3000); return r; }), children: pr.install?.state === "running" ? "Installing GE-Proton…" : "Install latest GE-Proton" }) })] }), nvCur.low_latency === "ultra" && pr?.ready && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Ultra: pick ", pr.tools.filter((t) => t.ok).map((t) => t.name).join(" or "), " for the game (Properties > Compatibility), or for every game in Steam Settings > Compatibility. ", pr.install?.state === "done" ? pr.install.message : ""] }) }), (() => {
                    const once = s?.game_mode && nv.loader !== "loaded" && !!nv.enabled; // the loader is not in this Game Mode yet: one restart
                    return once && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || gameUp, onClick: () => run(() => applyNvidia()), children: gameUp ? "Exit the game (one-time restart)" : nvb ? "Apply (one-time Steam restart)" : "Apply (one-time Game Mode restart)" }) });
                })()] }));
    };
    const amdExtraRows = () => {
        if (!amd)
            return null;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [(amdCur.afmf ?? "off") !== "off" && !amd.afmf?.installed && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await amdAfmf(true); setAmdS(await getAmd()); return r; }), children: ["Install Fluid Motion Frames (afmf-linux ", amd.afmf?.version, ")"] }) }), amd.afmf?.lsfg && (amdCur.afmf ?? "off") !== "off" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ffb36b" }, children: "lsfg-vk is installed: it is kept out of games while Fluid Motion Frames is on (the two hang together)." }) }), String(amdCur.fsr4 ?? "").startsWith("4.1.2") && !amd.fsr4_412?.installed && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85 }, children: amd.fsr4_412?.state === "running" ? amd.fsr4_412.message : `FSR 4.1.2 comes inside AMD's Windows driver package: about 1 GB is downloaded from AMD once, the FSR file is kept (85 MB) and the rest deleted.${amd.fsr4_412?.state === "failed" ? ` ${amd.fsr4_412.message}` : ""}` }) }), amd.fsr4_412?.state !== "running" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await amdFsr4(true); setAmdS(await getAmd()); return r; }), children: "Download FSR 4.1.2" }) })] }), amd.fsr4_412?.installed && !String(amdCur.fsr4 ?? "").startsWith("4.1.2") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await amdFsr4(false); setAmdS(await getAmd()); return r; }), children: "Remove FSR 4.1.2 (frees 85 MB)" }) }), amdCur.fsr4 === "latest" && pr && !pr.tools.some((t) => /GE-Proton/i.test(t.name)) && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.85 }, children: ["FSR 4 upgrade needs GE-Proton (none installed). ", pr.install?.message ?? ""] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || pr.install?.state === "running", onClick: () => run(async () => { const r = await installProton(); setTimeout(async () => setPr(await getProton()), 3000); return r; }), children: pr.install?.state === "running" ? "Installing GE-Proton…" : "Install latest GE-Proton" }) })] }), amdCur.fsr4 === "latest" && pr?.tools.some((t) => /GE-Proton/i.test(t.name)) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["FSR 4: pick ", pr.tools.filter((t) => /GE-Proton/i.test(t.name)).map((t) => t.name).slice(-1)[0], " for the game (Properties > Compatibility). ", pr.install?.state === "done" ? pr.install.message : ""] }) }), amdOnce && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock || !!amd.game, onClick: () => run(() => applyAmd()), children: amd.game ? "Exit the game (one-time restart)" : "Apply (one-time Game Mode restart)" }) })] }));
    };
    const setVrr = (v) => run(async () => {
        const was = live?.vrr ?? 0;
        const r = await setLive("vrr", v ? 1 : 0);
        setLive_(await getLive());
        if (r.ok && v)
            DFL.showModal(SP_JSX.jsx(KeepVrr, { onDone: async (kept) => { if (kept)
                    await confirmLive();
                else
                    await setLive("vrr", was); setLive_(await getLive()); setMsg(kept ? "Variable refresh rate kept." : "Variable refresh rate switched back."); } }));
        return r;
    });
    const setAwakeNow = (v) => run(async () => {
        const r = await setKeepAwake(v);
        const a = await getKeepAwake();
        setAwake(a);
        await (v ? steamSleep(0, 0) : steamSleep(a.prev[0], a.prev[1]));
        return r;
    });
    const setBestRes = (v) => run(async () => { const r = await setGameRes(v); setGr(await getGameRes()); return r; });
    const setBigArt = (v) => run(async () => { const r = await setSteamUi(v); setSui(await getSteamUi()); if (r.ok && r.restart) {
        const g = await restartGamemode();
        return { ok: true, message: `${r.message} ${g.message}` };
    } return r; });
    const setLiveNow = (k, v) => run(async () => { const r = await setLive(k, v); setLive_(await getLive()); return r; });
    // An AMD or Intel eGPU needs neither the patched nvidia-open build (the long part of an install)
    // nor the GBM-scanout gamescope (that exists only to fix the NVIDIA scan-out corruption).
    // Everything else - hot-plug attach, safe detach, cable-pull recovery, the session fallback,
    // audio follow - is vendor-neutral and is still installed.
    return {
        setAwakeNow, setBestRes, setBigArt, needs, wants, tab, setTab_, setTab, nv, setNv, nvEdit, setNvEdit_, setNvEdit, live, setLive_, amd, setAmdS, amdEdit, setAmdEdit, ags, setAgs, pr,
        setPr, gs, setGs, logOpen, setLogOpen, su, setSu, up, setUp, tv, setTv, trm, setTrm, vram, setVram, cecAdv, setCecAdv, lab, setLab, drv, setDrv,
        drvPick, setDrvPick, perGame, setPerGame, labScope, setLabScope, loadDrv, vers, setVers, pickVer, setPickVer, tpad, setTpad, ad, setAd, mm, setMm,
        usb4, setUsb4, report, setReport, share, setShare, gr, setGr, sui, setSui, lpad, setLpad, gk, setGk, shaders, setShaders, awake, setAwake, tr, setTr,
        staleChecked, s, setS, scr, setScr, msg, setMsg, busyNow, setBusy, busy, pl, setPl, off, setOff, clk, setClk, pt, setPt, xoff, setXoff, intro,
        setIntro, introAsked, refresh, vend, gameUp, keepFocus, lock, running, run, gear, nvb, tel, plMin, plStep, plNow, plOk, xg, xgCap, clkMax, xgTop, xgLive,
        ptNow, xoffNow, lightOn, introTimer, endIntro, lightFx, clkNow, controlsOk, egpuMounted, tvWakes, askUninstall, WHAT, withConflictCheck,
        withKernelAsk, confirmInstall, confirmInstallNow, driverMissing, behind, needsInstall, updateReady, installFor, installClick, noticeRows, reportRows,
        xgRows, powerRows, shaderRows, presetRows, labRows, labScreenRows, undervoltRows, perfRows, driverLabRows, modRows, vramRows, askAttach, askDetach,
        askScreen, askBeta, askMain, askBack, setNvCec, nvCur, saveNv, amdCur, saveAmd, amdOnce, amdCard, amdCaps, gmRow, resultRows, nvExtraRows,
        amdExtraRows, setVrr, setLiveNow, plMax, clkMin,
    };
}
// The classic look: one side panel with a page switcher (Setup > "New look" off)
function Classic() {
    const { tab, setTab, nv, setNv, setNvEdit, live, setLive_, amd, setAmdS, setAmdEdit, ags, gs, logOpen, setLogOpen, su, up, tv, trm, setTrm, cecAdv, setCecAdv, lab, setLab, drv, setDrv, loadDrv, vers, setVers, pickVer, setPickVer, tpad, setTpad, ad, usb4, gr, sui, lpad, setLpad, gk, setGk, awake, tr, s, scr, setScr, msg, setMsg, busy, refresh, gameUp, keepFocus, lock, run, gear, nvb, tel, xg, xgCap, xgLive, tvWakes, askUninstall, confirmInstall, behind, installFor, noticeRows, reportRows, xgRows, powerRows, shaderRows, presetRows, labRows, labScreenRows, undervoltRows, perfRows, driverLabRows, modRows, vramRows, askAttach, askDetach, askScreen, askBeta, askMain, askBack, setNvCec, nvCur, saveNv, amdCur, saveAmd, amdCard, amdCaps, gmRow, resultRows, nvExtraRows, amdExtraRows, setVrr, setAwakeNow, setBestRes, setBigArt, } = useBuddy();
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(DFL.PanelSection, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab(tab === "main" ? "details" : "main"), children: tab === "main" ? "Show details" : "Back to main" }) }), tab !== "setup" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("setup"), children: "Setup & updates" }) })), tab !== "amd" && su?.installed_version && su.installed_vendor === "amd" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { setAmdEdit(null); setTab("amd"); }, children: "Adrenaline Settings" }) })), tab !== "nvidia" && su?.installed_version && su.installed_vendor !== "amd" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { setNvEdit(null); setTab("nvidia"); }, children: "NVIDIA settings" }) })), tab === "main" && !!trm?.routes.length && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("tv"), children: "TV controls" }) }))] }), tab === "main" && (SP_JSX.jsxs(DFL.PanelSection, { title: nvb ? "GPU" : "eGPU", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: DFL.staticClasses.Text, children: s ? (nvb ? `${gpuName(tel["name"]) || "NVIDIA GPU"} · ${s.driver_loaded ? `driver ${tel["driver_version"] ?? ""}` : "driver not loaded"}${s.game_mode ? "" : " · Desktop"}` : stateLine(s)) : "Loading…" }) }), noticeRows(), !nvb && !!s?.resets?.count && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["This device was reset by its hardware ", s.resets.count === 1 ? "once" : `${s.resets.count} times`, " while the eGPU was connected (last: ", s.resets.last, "). Always use Safe Detach before unplugging."] }) }), s && !s.game_mode && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["In Desktop mode use the ", appName(), " desktop app."] }) }), !nvb && gameUp && s?.game_mode && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#f0b429" }, children: "A game is running. Exit it first to switch screens, attach or detach the eGPU: each of these restarts Game Mode." }) }), !nvb && SP_JSX.jsxs(SP_JSX.Fragment, { children: [s?.attach_pending && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: "eGPU plugged in. Close the game, then press Attach." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !s?.game_mode || gameUp || (s?.present && (s?.on_egpu || s?.egpu_handheld)), onClick: askAttach, children: "Attach eGPU" }) }), s?.game_mode && (s.on_egpu || s.egpu_handheld) && !s.output.startsWith("eDP") && su?.installed_vendor !== "amd" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "13px" }, children: [SP_JSX.jsxs("span", { children: ["Game Mode is on ", screenName(s)] }), gear(s.output.split(",")[0], screenName(s))] }) })), s?.game_mode && (s.on_egpu || s.egpu_handheld) && screenTargets(s, tvWakes).filter((t) => t.name !== s.output).map((t) => (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { position: "relative" }, children: [SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || gameUp, onClick: () => askScreen(t), children: SP_JSX.jsxs("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }, children: [SP_JSX.jsx("span", { style: { flex: "0 0 auto" }, children: t.photo ? SP_JSX.jsx(Pic, { ...t.photo, width: 96, minH: 40 }) : SP_JSX.jsx("span", { dangerouslySetInnerHTML: { __html: t.icon } }) }), t.name === "eDP-1" && HH_NAME && SP_JSX.jsx("div", { style: { fontSize: "10px", opacity: 0.6, marginTop: "-4px" }, children: HH_NAME }), SP_JSX.jsxs("div", { style: { textAlign: "center", fontSize: t.name === "eDP-1" ? "12px" : undefined }, children: ["Show Game Mode on ", t.label, t.xr && SP_JSX.jsx("span", { style: { fontSize: "10px", background: "#1a9fff", borderRadius: "2px", padding: "0 4px", marginLeft: "6px" }, children: "XR" }), SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.7 }, children: t.detail })] })] }) }), t.name !== "eDP-1" && su?.installed_vendor !== "amd" && gear(t.name, t.label, { position: "absolute", top: "6px", right: "6px" })] }) }, t.name))), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !s?.game_mode || !s?.present || gameUp, onClick: askDetach, children: "Safe Detach" }) }), gmRow()] }), resultRows(), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => run(() => checkUpdate(false)), children: "Check for updates" }) }), su?.installed_version && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: async () => setVers(vers ? null : await getVersions()), children: [vers ? "▾" : "▸", " Install another version"] }) }), vers && (vers.versions.length ? SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Version (last 5)", rgOptions: vers.versions.map((v) => ({ data: v, label: v })), selectedOption: pickVer || vers.versions[0], onChange: (o) => setPickVer(String(o.data)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => {
                                        const v = pickVer || vers.versions[0];
                                        DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Install ${v}?`, strDescription: `EGPU Buddy ${v} replaces ${vers.installed}: system files and plugin. The NVIDIA driver is not changed. Takes a minute or two; the plugin reloads.`, strOKButtonText: "Install", strCancelButtonText: "Cancel", onOK: () => run(() => installVersion(v)) }));
                                    }, children: `Install ${pickVer || vers.versions[0]}` }) })] }) : SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: vers.error || "No other versions yet: from this version on, each new release is added here (up to 5)." }) })), su?.installed_version && (SP_JSX.jsx(SP_JSX.Fragment, { children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: askUninstall, children: "Uninstall" }) }) })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "11px", opacity: 0.7 }, children: [appName(), " ", PLUGIN_VERSION, nvb ? " (experimental)" : "", su && !su.installed_version ? " · not installed" : "", " \u00B7 ", up ? (up.available ? `update ${up.available} available` : up.checked ? "up to date" : "update check pending") : "…", up?.auto_update ? " · auto-update on" : " · auto-update off"] }) })] })), tab === "details" && !s && (SP_JSX.jsx(DFL.PanelSection, { title: nvb ? "GPU details" : "eGPU details", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "No eGPU connected. Setup, updates and uninstall are still available above." }) }) })), tab === "details" && s && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: nvb ? "GPU details" : "eGPU details", children: !s.present ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { className: DFL.staticClasses.Text, children: nvb ? "No NVIDIA card found (the driver is ready for one)." : "eGPU not connected." }) }), SP_JSX.jsx(Row, { k: "Session", v: s.game_mode ? "Game Mode on handheld" : "Desktop" })] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [s.dock && SP_JSX.jsx(Row, { k: "Dock", v: s.dock }), SP_JSX.jsx(Row, { k: "GPU", v: gpuName(tel["name"]) || (s.present ? s.bdf : "absent") }), SP_JSX.jsx(Row, { k: "Driver", v: s.driver_loaded ? `nvidia ${tel["driver_version"] ?? ""}` : "not loaded" }), SP_JSX.jsx(Row, { k: "PCIe", v: s.present ? `${s.link.speed} x${s.link.width}` : "" }), !nvb && ad?.usb4 && usb4.total !== undefined && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { padding: "6px 8px", borderRadius: "4px", fontSize: "12px",
                                            background: usb4.slow ? "#3a2a14" : "#1a3a57", border: `1px solid ${usb4.slow ? "#e3a33b" : "#1a9fff"}` }, children: [SP_JSX.jsxs("div", { style: { display: "flex", justifyContent: "space-between" }, children: [SP_JSX.jsx("span", { style: { fontWeight: 600 }, children: "USB4 link" }), SP_JSX.jsxs("b", { children: [usb4.total, " Gb/s \u00B7 ", usb4.lanes, " \u00D7 ", usb4.per_lane] })] }), SP_JSX.jsx("div", { style: { opacity: 0.85, marginTop: "2px" }, children: usb4.slow ? (usb4.lanes < 2 ? "1 lane: check the cable or port" : "slow link: check the cable or port") : usb4.name })] }) })), SP_JSX.jsx(Row, { k: "Session", v: nvb ? (s.game_mode ? "Game Mode" : "Desktop") : s.game_mode ? (s.on_egpu ? `Game Mode on ${screenName(s)}` : s.egpu_handheld ? `${s.output.startsWith("eDP") ? "Handheld" : screenName(s)} + eGPU` : "Game Mode on panel") : "Desktop" }), (scr?.length ? scr : s.displays.map((d) => ({ connector: d.name, name: d.model, state: d.enabled ? "" : "off" }))).map((x) => (SP_JSX.jsx(Row, { k: x.name || x.connector, v: [screenState[x.state], x.connector.startsWith("HDMI") ? "HDMI" : x.connector.startsWith("DP") ? "DisplayPort" : x.connector].filter(Boolean).join(" · ") }, x.connector))), scr?.some((x) => x.ddc) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await wakeScreens(); getScreens().then(setScr).catch(() => { }); return r; }), children: "Wake screens" }) }), SP_JSX.jsx(Row, { k: "Audio", v: nvb ? audioName(s.audio_sink, s.bdf).replace(/^eGPU/, "GPU") : audioName(s.audio_sink, s.bdf) }), SP_JSX.jsx(Row, { k: "Temp", v: tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : "" }), SP_JSX.jsx(Row, { k: "Power", v: tel["power.draw"] ? (Number.isFinite(Number(tel["power.limit"])) ? `${Math.round(Number(tel["power.draw"]))} / ${Math.round(Number(tel["power.limit"]))} W` : xgLive.target ? `${Math.round(Number(tel["power.draw"]))} / ${xgLive.target} W target` : xgCap !== null ? `${Math.round(Number(tel["power.draw"]))} / ${xgCap} W cap` : `${Math.round(Number(tel["power.draw"]))} W`) : "" }), SP_JSX.jsx(Row, { k: "Core / mem", v: tel["clocks.gr"] ? `${tel["clocks.gr"]} / ${tel["clocks.mem"]} MHz` : "" }), SP_JSX.jsx(Row, { k: "VRAM", v: tel["memory.used"] ? `${tel["memory.used"]} / ${tel["memory.total"]} MiB` : "" }), SP_JSX.jsx(Row, { k: "Load", v: tel["utilization.gpu"] ? `${tel["utilization.gpu"]} %` : "" }), SP_JSX.jsx(Row, { k: "Fan", v: tel["fan.speed"] && Number.isFinite(Number(tel["fan.speed"])) ? `${tel["fan.speed"]} %` : (tel["name"] && s.dock ? (xg ? `${s.xgm?.fan ?? "auto"} mode (set in the XG Mobile; its speed is not readable)` : "run by the dock (not readable on Linux)") : "") })] })) }), (SP_JSX.jsx(DFL.PanelSection, { title: "Support report", children: reportRows() })), s.present && xg && s.driver_loaded && (SP_JSX.jsx(DFL.PanelSection, { title: "XG Mobile", children: xgRows() })), powerRows()] })), tab === "setup" && SP_JSX.jsx(DFL.PanelSection, { title: "Look", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(LookSwitch, {}) }) }), tab === "setup" && (SP_JSX.jsxs(DFL.PanelSection, { title: "System integration", children: [su?.unsupported && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ff6b6b" }, children: su.unsupported }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: su ? (su.installed_version ? (behind ? "Installed — press Install to finish updating" : "Installed") : "Not installed") : "…" }) }), su?.untested && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Hardware: ", su.untested.split("\n").join("; "), ". ", su.accepted_untested ? "Risk notice accepted." : "Risk notice not accepted yet."] }) }), su?.cmdline_missing && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Kernel parameters not active: ", su.cmdline_missing] }) }), !!su?.kernel_choices?.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su.busy, onClick: () => DFL.showModal(SP_JSX.jsx(KernelModal, { choices: su.kernel_choices, ok: "Apply" })), children: "Startup settings" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Reinstalls everything the first run installs. Safe to run again." }) }), su?.busy && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(Progress, { pct: su.progress, title: "Installing", step: su.step, started: su.started, expect: su.expect }) }), su && !su.unsupported && !su.busy && su.rc !== null && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: su.rc === 0 ? "#4caf50" : "#ff6b6b" }, children: su.rc === 0 ? "Finished." : su.setup_error || `Failed (rc ${su.rc}).` }) }), nvb ? (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85 }, children: "NV GPU Buddy (experimental): EGPU Buddy for a built-in NVIDIA card. eGPU features are not part of this mode, and it only takes the updates marked for it." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => confirmInstall("Reinstall / update NV GPU Buddy", () => installSystem(false)), children: "Reinstall / update system integration" }) })] })) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [!su?.installed_version && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.9 }, children: [SP_JSX.jsx("b", { children: "Which eGPU will you connect?" }), " Pick one now - it only decides whether the NVIDIA driver is built. The eGPU does not need to be plugged in, and you can run the other install later if you change cards."] }) })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => su?.installed_version && su.installed_vendor !== "amd" ? confirmInstall("Reinstall / update", () => installSystem(false)) : installFor("nvidia"), children: su?.installed_version ? (su.installed_vendor === "amd" ? "Switch to the NVIDIA install (builds the driver)" : "Reinstall / update system integration") : "NVIDIA eGPU - install (builds the driver)" }) }), !su?.installed_version && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.7 }, children: "Builds the patched NVIDIA driver and the gamescope scan-out fix. Takes several minutes." }) })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => installFor("amd"), children: su?.installed_version ? (su.installed_vendor === "amd" ? "Reinstall / update (AMD / Intel, beta)" : "Switch to the AMD / Intel install (beta; removes the NVIDIA driver)") : "AMD / Intel eGPU (beta) - install (no driver build)" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.7 }, children: "Skips the NVIDIA driver build and the NVIDIA-only gamescope fix. Keeps hot-plug, safe detach, cable-pull recovery, audio follow and the flood protections. Beta: not yet tested on real AMD or Intel hardware." }) }), su?.installed_version && su.installed_vendor === "amd" && su.egpu_on_bus === "nvidia" && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ffb300" }, children: "An NVIDIA eGPU is connected, but this machine was set up with the AMD install, which skips the NVIDIA driver. Run the NVIDIA install above to add it." }) })), su?.installed_version && su.installed_vendor !== "amd" && (su.egpu_on_bus === "amd" || su.egpu_on_bus === "intel") && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#ffb300" }, children: "A non-NVIDIA eGPU is connected. The NVIDIA driver this install built is not used by it - the AMD / Intel install above suits this machine better." }) }))] })), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy || !su?.installed_version, onClick: askUninstall, children: "Uninstall system integration" }) }), su?.log && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setLogOpen(logOpen === "setup" ? "" : "setup"), children: logOpen === "setup" ? "Hide install log" : "Show install log" }) }), su?.log && logOpen === "setup" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "10px", whiteSpace: "pre-wrap", opacity: 0.8 }, children: su.log }) })] })), tab === "setup" && tr?.available && (SP_JSX.jsxs(DFL.PanelSection, { title: "NVIDIA driver", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.85 }, children: ["Supported cards: ", SERIES, " (driver ", tr.main, "); GTX 10 (driver ", tr.gtx10, ", testing)."] }) }), tr.fit && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", color: "#f0b429" }, children: [fitLine(tr), "."] }) }), (tr.fit === "needs-580" || tr.fit === "needs-main") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || tr.running || !!su?.busy || gameUp || !s?.game_mode, onClick: () => fitDialog(tr, undefined, run), children: "Install the driver for this card" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.85 }, children: ["Main driver: ", tr.main, ".", tr.current === "beta" && tr.beta_now ? ` Beta: ${tr.beta_now}.` : "", " Running now: ", tr.installed || "not installed", "."] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85 }, children: tr.current === "gtx10" ? `You are on the GTX 10 series driver (testing). NVIDIA CEC, the VRAM test patch and the Driver Lab belong to the main driver and are not available on it.`
                                : tr.current === "beta" ? `You are on the beta driver ${tr.beta_now}: NVIDIA's newest release with EGPU Buddy's patches carried over by the Driver Lab. "Switch to driver ${tr.main}" goes back to the main driver.`
                                    : tr.beta_ready ? `Beta: NVIDIA ${tr.beta_ready}. The Driver Lab carried EGPU Buddy's patches over to it and built it on this device. Not tested by EGPU Buddy yet; if it does not come up, your current driver comes back by itself.`
                                        : tr.beta ? `Beta: NVIDIA ${tr.beta}, found by the Driver Lab's daily check: ${tr.beta_class === "A" ? "EGPU Buddy's patches carry over (the recipe is being prepared)" : tr.beta_class === "B" ? "the patches apply, a review by hand is needed" : "the patches do not carry over yet"}.`
                                            : tr.watch ? "Beta: none. The Driver Lab checks NVIDIA for a newer driver every day." : "Beta: none. Turn on the Driver Lab's release watch (NVIDIA settings > Advanced Tinkering) to check NVIDIA for newer drivers every day." }) }), tr.beta_ready && tr.current !== "beta" && tr.current !== "gtx10" && !tr.fit && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: busy || tr.running || !!su?.busy || gameUp || !s?.game_mode, onClick: askBeta, children: ["Try beta driver ", tr.beta_ready] }) })), tr.message && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: tr.state === "failed" ? "#ff6b6b" : tr.state === "kept" ? "#4caf50" : "#f0b429" }, children: tr.message }) }), (tr.current !== "main" || tr.main_update) && !tr.fit && !(tr.current === "gtx10" && tr.card) && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: busy || tr.running || !!su?.busy || gameUp || !s?.game_mode, onClick: askMain, children: ["Switch to driver ", tr.main] }) })), tr.current === "gtx10" && !!tr.back && !tr.fit && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || tr.running || gameUp || !s?.game_mode, onClick: askBack, children: `Return to the previous driver ${tr.back}` }) })), tr.current === "main" && !!tr.back && /^620\./.test(tr.back) && tr.back !== tr.main && (SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || tr.running || gameUp || !s?.game_mode, onClick: askBack, children: `Return to the previous driver ${tr.back}` }) })), tr.log && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setLogOpen(logOpen === "trial" ? "" : "trial"), children: logOpen === "trial" ? "Hide driver log" : "Show driver log" }) }), tr.log && logOpen === "trial" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "10px", whiteSpace: "pre-wrap", opacity: 0.8 }, children: tr.log }) })] })), tab === "setup" && !nvb && s?.present && s.game_mode && (SP_JSX.jsxs(DFL.PanelSection, { title: "Game screen", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Play games on", disabled: busy || gameUp, selectedOption: s.output && s.output !== "*" ? s.output : "eDP-1", rgOptions: screenTargets(s, tvWakes).map((t) => ({ data: t.name, label: t.name === "eDP-1" ? "Handheld screen (games on the eGPU)" : t.label })), onChange: (o) => { if (o.data !== s.output)
                                run(() => setGameScreen(o.data)); } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: gameUp ? "Exit the game first: switching screens restarts Game Mode." : "Switching restarts Game Mode on the chosen screen (dark for a few seconds)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "XR glasses passthrough: glasses plugged into the handheld's USB-C show your eGPU games, with no HDMI-to-USB-C adapter on the eGPU needed." }) })] })), tab === "setup" && awake && (SP_JSX.jsx(DFL.PanelSection, { title: "Sleep", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Keep awake", disabled: !awake.egpu && !awake.enabled, description: `Off by default. On: while the eGPU is plugged in, the machine never goes to sleep by itself (Steam's sleep timers are set to Never and put back when you switch it off). The Sleep button still works, and screens still turn off when idle and wake on mouse, keyboard or controller. Without an eGPU it pauses and comes back with the eGPU.${awake.enabled && !awake.egpu ? " Paused: no eGPU plugged in." : ""}`, checked: awake.enabled, onChange: setAwakeNow }) }) })), tab === "setup" && gr && (SP_JSX.jsx(DFL.PanelSection, { title: "Games", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Best resolution and refresh rate on every screen", description: "On by default. Steam runs big external screens (XR glasses in ultrawide, 1440p, 4K) at 1920x1080 and starts games there with black bars. With this on, Game Mode uses each screen's highest resolution and refresh rate, follows the glasses into and out of ultrawide, and games start at the screen's size. Games you set yourself are left alone; switching this off leaves Steam's settings as they are.", checked: gr.enabled, onChange: setBestRes }) }) })), tab === "setup" && !nvb && gk?.available && (() => {
                const tog = (key, v) => run(async () => { const r = await setGpuKeep(key, v); const g = await getGpuKeep(); setGk(g); await tabPrefs(g); return r; });
                return (SP_JSX.jsxs(DFL.PanelSection, { title: "eGPU and handheld (needs testing)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Keep each GPU's shaders", checked: gk.shader_keep, disabled: busy, onChange: (v) => tog("shader_keep", v), description: "Off by default. Steam deletes the other GPU's compiled shaders on every switch between the eGPU and the handheld, so games show Processing Vulkan shaders again. On: each GPU keeps its own, and the memory Steam leaves behind at each restart is cleared. Takes effect at the next Game Mode start." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("shaders"), children: "Shader caches" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Game settings per GPU", checked: gk.game_presets_on, disabled: busy, onChange: (v) => tog("game_presets_on", v), description: "Off by default. On: the settings files you pick for a game are kept once for the eGPU and once for the handheld, and swapped at each switch (for example High on the eGPU, Low on the handheld)." }) }), gk.game_presets_on && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", onClick: () => setTab("presets"), children: ["Settings files (", gk.presets.length, ")"] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "EGPU Buddy tab in Quick Access", checked: gk.qam_tab, disabled: busy, onChange: (v) => tog("qam_tab", v), description: "Off by default. On: EGPU Buddy gets its own icon in the Quick Access menu, next to Decky's. It stays in Decky's list too." }) }), gk.qam_tab && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Only while an eGPU is attached", checked: gk.qam_tab_egpu_only, disabled: busy, onChange: (v) => tog("qam_tab_egpu_only", v), description: "Off by default. On: the icon shows when an eGPU is plugged in and goes away when it is not." }) })] }));
            })(), tab === "shaders" && (SP_JSX.jsxs(DFL.PanelSection, { title: "Shader caches", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("setup"), children: "Back to setup" }) }), shaderRows()] })), tab === "presets" && gk && (SP_JSX.jsxs(DFL.PanelSection, { title: "Game settings per GPU", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("setup"), children: "Back to setup" }) }), presetRows()] })), tab === "setup" && nv?.available && (SP_JSX.jsxs(DFL.PanelSection, { title: "NVIDIA settings (experimental)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => { setNvEdit(null); setTab("nvidia"); }, children: "Open NVIDIA settings" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: nv.active ? "Some settings are changed from their defaults." : "All on their defaults: nothing is changed." }) })] })), tab === "nvidia" && nv?.available && (() => {
                const cur = nvCur;
                return (SP_JSX.jsxs(DFL.PanelSection, { title: "NVIDIA settings (experimental)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("setup"), children: "Back to setup" }) }), gs?.running && (() => {
                            const st = Object.values(gs.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
                            return SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", padding: "6px 8px", borderRadius: "4px", background: "#1a3a57", border: "1px solid #1a9fff" }, children: [SP_JSX.jsxs("b", { children: ["Running: ", gs.game] }), SP_JSX.jsx("div", { style: { opacity: 0.85, marginTop: "2px" }, children: set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active in this game.` : "Every setting is on its default." })] }) });
                        })(), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: nvb ? "Global settings for every game Steam starts on the NVIDIA GPU; a setting on its default changes nothing." : "Global settings for every game that renders on the NVIDIA eGPU. Games on the handheld's own GPU never get them; a setting on its default changes nothing." }) }), NV_ROWS.map((r) => SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx(DFL.DropdownItem, { layout: "below", label: r.label, description: r.key === "power" ? r.desc : `Next game launch. ${r.desc}`, disabled: lock, selectedOption: cur[r.key] ?? r.opts[0][0], rgOptions: r.opts.map(([d, l]) => ({ data: d, label: l })), onChange: (o) => { if (keepFocus)
                                        ui(`nvidia pick ${r.key} = ${o.data}`); saveNv({ ...cur, [r.key]: o.data }); } }), gs?.running && SP_JSX.jsx(GameState, { st: gs.settings?.[r.key] })] }, r.key)), nvExtraRows(), msg && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: msg }) }), gameUp && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.85 }, children: "A game is running: it keeps its settings until you start it again. For an instant change use System settings (live) below." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: nv.loader === "loaded" ? "Changes apply the next time a game starts; no restart." : nvb ? "First time only: Steam restarts once so it starts with the settings loader. After that, changes apply at the next game launch." : "First time only: Game Mode restarts once so Steam starts with the settings loader. After that, changes apply at the next game launch." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => saveNv({ ...(nv.defaults ?? {}) }), children: "Restore defaults" }) }), nv.enabled && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await nvidiaOff(); setNv(await getNvidia()); setNvEdit(null); return r; }), children: "Turn off completely" }) }), !!nv.games?.length && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: [nv.games.length, " game(s) ship their own dxvk.conf; it is read after these settings, so its options win: ", nv.games.map((g) => g.game + (g.overridden.length ? ` (own ${g.overridden.join(", ")})` : "")).join(" · ")] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: async () => setLab(lab ? null : await getNvLab()), children: [lab ? "▾" : "▸", " Advanced Tinkering (lab)"] }) }), lab && SP_JSX.jsxs(SP_JSX.Fragment, { children: [labRows(), lab.master && SP_JSX.jsxs(SP_JSX.Fragment, { children: [labScreenRows(), !xg && SP_JSX.jsx(SP_JSX.Fragment, { children: undervoltRows() }), perfRows(), tr?.current !== "gtx10" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: async () => { if (drv)
                                                    setDrv(null);
                                                else
                                                    await loadDrv(); }, children: [drv ? "▾" : "▸", " Driver Lab"] }) }), drv && SP_JSX.jsx(SP_JSX.Fragment, { children: driverLabRows() }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "11px", opacity: 0.6 }, children: ["Planned, not in this version: ", lab.planned.join(" · "), "."] }) })] })] }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.65 }, children: "* Experimental. Done with what Linux offers: DXVK and vkd3d-proton (Proton games), the NVIDIA driver's own options and NVIDIA's clock control, handed to each game as it starts (Steam games and non-Steam games added to Steam). A game's own launch options and dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. Not yet: FXAA, texture filtering quality, page flipping." }) })] }));
            })(), tab === "nvidia" && sui?.available && (SP_JSX.jsx(DFL.PanelSection, { title: "Steam menu", children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: nvb ? "Big Art mode menu fix (NVIDIA)" : "Big Art mode menu fix (NVIDIA eGPU)", description: `Off by default. On ${nvb ? "an NVIDIA GPU" : "the NVIDIA eGPU"} Steam's interface compositor cannot start, so in Big Art mode the main menu slides in over a black bar. On: ${appName()} supplies what it is missing, on the NVIDIA GPU; no Steam file is changed. Applies when ${nvb ? "Steam restarts" : "Game Mode restarts"}.${sui.enabled && sui.route ? (sui.active ? " Active now." : " Not active yet: restart Game Mode.") : ""}${sui.gpu_webviews === false ? (sui.enabled ? " Steam's GPU drawing for its interface is off (Steam turns it off after its interface crashes): turned back on at the next Game Mode start." : " Steam's GPU drawing for its interface is off: turning the fix on also turns it back on.") : ""}`, checked: !!sui.enabled, onChange: setBigArt }) }) })), tab === "amd" && amd?.available && (() => {
                const cur = amdCur, c = amdCard, caps = amdCaps;
                return (SP_JSX.jsxs(DFL.PanelSection, { title: "Adrenaline Settings (experimental)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["Global settings for every game that renders on the AMD eGPU", c.name ? ` (${c.name})` : "", ". Games on the handheld's own GPU never get them; a setting on its default changes nothing."] }) }), ags?.running && (() => {
                            const st = Object.values(ags.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
                            return SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", padding: "6px 8px", borderRadius: "4px", background: "#57301a", border: "1px solid #ff6a1a" }, children: [SP_JSX.jsxs("b", { children: ["Running: ", ags.game] }), SP_JSX.jsx("div", { style: { opacity: 0.85, marginTop: "2px" }, children: set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active in this game.` : "Every setting is on its default." })] }) });
                        })(), AMD_ROWS.filter((r) => r.key !== "afmf_search" || (cur.afmf ?? "off") !== "off").map((r) => SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx(DFL.DropdownItem, { layout: "below", label: r.label, description: `Next game launch. ${r.desc}`, disabled: lock, selectedOption: cur[r.key] ?? r.opts[0][0], rgOptions: r.opts.filter(([d]) => d !== "al2" || amd.al2 || cur[r.key] === "al2").map(([d, l]) => ({ data: d, label: l })), onChange: (o) => saveAmd({ ...cur, [r.key]: o.data }) }), ags?.running && SP_JSX.jsx(GameState, { st: ags.settings?.[r.key] })] }, r.key)), amdExtraRows(), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: amd.loader === "loaded" ? "Changes apply the next time a game starts; no restart." : "First time only: Game Mode restarts once so Steam starts with the settings loader. After that, changes apply at the next game launch." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => saveAmd({ ...(amd.defaults ?? {}) }), children: "Restore defaults" }) }), amd.afmf?.ours && (cur.afmf ?? "off") === "off" && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await amdAfmf(false); setAmdS(await getAmd()); return r; }), children: "Remove Fluid Motion Frames" }) }), amd.enabled && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(async () => { const r = await amdOff(); setAmdEdit(null); setAmdS(await getAmd()); return r; }), children: "Turn off completely" }) }), msg && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: msg }) }), caps.length > 1 && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { layout: "below", label: "Power limit", disabled: lock, description: `Instant. Within the card's own range (${c.cap_min}-${c.cap_max} W). The card goes back to its default (${c.cap_default ?? "?"} W) when it is unplugged or the machine restarts.`, selectedOption: c.cap, rgOptions: caps.map((w) => ({ data: w, label: `${w} W${w === c.cap_default ? " (default)" : ""}` })), onChange: (o) => run(async () => { const r = await setAmdCap(o.data); setAmdS(await getAmd()); return r; }) }) }), c.name && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Field, { label: "Smart Access Memory", focusable: true, children: (c.bar_mb ?? 0) > 256 ? `On · ${Math.round((c.bar_mb ?? 0) / 1024)} GB window` : `Off · ${c.bar_mb ?? "?"} MB window` }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Field, { label: "Clock / memory", focusable: true, children: [(c.sclk || "?").replace(/mhz/i, " MHz"), " / ", (c.mclk || "?").replace(/mhz/i, " MHz")] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.Field, { label: "Temperature \u00B7 power", focusable: true, children: [c.temp ?? "?", " \u00B0C \u00B7 ", c.power ?? "?", " W"] }) })] }), !c.name && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "No AMD eGPU attached: the card's power limit and readouts show here when it is." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.65 }, children: "* Experimental. Done with what Linux offers: Mesa's own driver options, DXVK and vkd3d-proton (Proton games), handed to each game Steam starts on the AMD eGPU. A game's own launch options and dxvk.conf always win; EGPU_NVT_OFF=1 as a launch option keeps one game out. Frame limit, tearing, VRR, HDR, scaling (FSR / integer) and sharpness are in Steam's own Performance menu, so they are not repeated here." }) })] }));
            })(), tab === "amd" && amd && !amd.available && SP_JSX.jsxs(DFL.PanelSection, { title: "Adrenaline Settings", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: "Not installed yet: update EGPU Buddy (Setup & updates)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("main"), children: "Back" }) })] }), tab === "nvidia" && live?.available && (SP_JSX.jsxs(DFL.PanelSection, { title: "System settings (live)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Instant, also in a running game. These are Steam's own Game Mode settings (the same switches as its Performance menu), for every game on this screen; Steam's per-game profiles can set them back." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.DropdownItem, { label: "Frame limit", description: "System setting \u00B7 instant", selectedOption: live.fps ?? 0, rgOptions: [0, 30, 40, 45, 60, 72, 90, 120, 144].map((f) => ({ data: f, label: f ? `${f} FPS` : "Off" })), onChange: (o) => run(async () => { const r = await setLive("fps", o.data); setLive_(await getLive()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Allow tearing", description: "System setting \u00B7 instant. Vertical sync off for the whole screen.", checked: !!live.tearing, onChange: (v) => run(async () => { const r = await setLive("tearing", v ? 1 : 0); setLive_(await getLive()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Variable refresh rate", description: "System setting \u00B7 instant, on screens that support it (testing on NVIDIA). Turning it on asks to keep it; without an answer it switches back in 15 s.", checked: !!live.vrr, onChange: setVrr }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Upscaling sharpness", description: "System setting \u00B7 instant, with Steam's FSR or NIS scaling filter (0 = sharpest).", value: live.sharpness ?? 2, min: 0, max: 20, step: 1, onChange: (v) => run(async () => { const r = await setLive("sharpness", v); setLive_(await getLive()); return r; }) }) })] })), tab === "setup" && (SP_JSX.jsxs(DFL.PanelSection, { title: "Updates", children: [su?.slow_build && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "Updating SteamOS or switching it to Beta / Preview can undo EGPU Buddy's Game Mode fixes for a while: the new SteamOS brings its own gamescope. EGPU Buddy's guard carries them over by itself after the next start (about 10-15 minutes; the main page shows it while it works)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Automatic updates", description: "Off (default): a new release is only announced here and you decide when to install it. On: it installs by itself when no game is running.", checked: !!up?.auto_update, onChange: (v) => run(() => setAutoUpdate(v)) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: busy || !!su?.busy, onClick: () => run(() => checkUpdate(false)), children: "Check for updates now" }) }), SP_JSX.jsx(ReleaseNotes, { label: up?.available ? `What's new in ${up.available}` : "Release notes" }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: up ? (up.available ? `Available: ${up.available}` : (up.checked ? "Up to date." : "Not checked yet.")) + (up.last_error ? ` ${up.last_error}` : "") : "…" }) })] })), tab === "setup" && (SP_JSX.jsxs(DFL.PanelSection, { title: "Extras (testing)", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: "All off by default." }) }), modRows(), !nvb && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "USB4 link speed", description: "Adds a USB4 row to the Details tab and warns about a slow cable or port.", checked: !!ad?.usb4, onChange: (v) => run(async () => { const r = await setAddon("usb4", v); await refresh(); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Handheld screen as touchpad", description: `Off by default. While the handheld screen is off because another screen is in use (XR glasses, a monitor or a TV, with or without an eGPU), the whole touchscreen works as a touchpad: pointer, tap to click (two fingers: right click), two-finger scroll, three-finger drag or double tap to drag. Game Mode and the desktop. Desktop only: four fingers up or down show the window previews, a long swipe left or right switches desktop, five fingers spread out show the desktop and pinched in bring the windows back.${tpad?.active ? " Active now." : ""}`, checked: !!tpad?.enabled, onChange: (v) => run(async () => { const r = await setTouchpad(v); setTpad(await getTouchpad()); return r; }) }) }), tpad?.enabled && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.SliderField, { label: "Touchpad speed", value: tpad?.speed ?? 2, min: 0.5, max: 4, step: 0.25, showValue: true, editableValue: false, onChange: (v) => { setTpad({ ...tpad, speed: v }); clearTimeout(tpSpeedT); tpSpeedT = setTimeout(() => setTouchpadOption("speed", v.toFixed(2)), 600); } }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Invert scroll direction", checked: !!tpad?.invert, onChange: (v) => run(async () => { const r = await setTouchpadOption("invert", v ? "on" : "off"); setTpad(await getTouchpad()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Three-finger drag", description: "Off: double tap to drag instead (tap, touch again and move to grab; lift to let go, or put the finger back within a moment to carry on).", checked: tpad?.three !== false, onChange: (v) => run(async () => { const r = await setTouchpadOption("drag", v ? "three" : "tap"); setTpad(await getTouchpad()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Keep the screen on for touch", description: "For touchscreens that stop working while their screen is off. With an eGPU, instead of switching it off, the handheld screen shows a dark touchpad picture at the lowest brightness, in Game Mode and on the desktop. Without an eGPU it stays off. On LCD screens the backlight still glows a little in the dark; OLED screens stay black.", checked: !!tpad?.keep_screen, onChange: (v) => run(async () => { const r = await setTouchpadOption("keepscreen", v ? "on" : "off"); setTpad(await getTouchpad()); return r; }) }) })] }), lpad?.available && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Legion Go 2 controller touchpad in Game Mode", description: "Off by default. In Game Mode the controller's right touchpad moves the pointer as it does on the desktop, with tap to click. Steam receives the touchpad but moves no pointer with it in Game Mode; this moves the pointer itself. The desktop is unchanged.", checked: !!lpad?.enabled, onChange: (v) => run(async () => { const r = await setLegionPad(v); setLpad(await getLegionPad()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "TV control tricks", description: `Off by default. Choosing the TV for Game Mode turns it on and switches it to the ${nvb ? "GPU" : "eGPU"}'s HDMI input; while it shows live TV or another input, the desktop leaves it out. LG webOS TVs over the network for now.`, checked: !!tv?.enabled, onChange: (v) => run(() => setTvControl(v)) }) }), tv?.enabled && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: tv.paired.length ? `Paired: ${tv.paired.join(", ")}` : "No TV paired yet." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => { setMsg("Choose Allow on the TV's prompt…"); run(pairTv); }, children: tv.paired.length ? "Pair again" : "Find and pair TV" }) })] })), (tv?.enabled || trm?.cec_remote) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Turn the TV off at Safe Detach", description: 'Off by default. Puts the TV to standby just before the eGPU lets go of it: through CEC when "TV remote" is on, or over the network for a paired LG TV (works with NVIDIA cards too). Not on a cable pull.', checked: !!trm?.off_at_detach, onChange: (v) => run(async () => { const r = await setTvOption("off_at_detach", v); setTrm(await getTvRemote()); return r; }) }) }), (tv?.enabled || trm?.cec_remote || trm?.off_at_poweroff) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Turn the TV off at power-off", description: "Off by default. Puts the TV to standby when the device powers off (not on a restart): through CEC, or over the network for a paired LG TV.", checked: !!trm?.off_at_poweroff, onChange: (v) => run(async () => { const r = await setTvOption("off_at_poweroff", v); setTrm(await getTvRemote()); return r; }) }) }), (trm?.cec_here || trm?.cec_remote) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "TV remote (CEC)", description: 'Off by default. Adds "TV controls" to the main page: TV volume and mute over CEC (SteamOS\'s CEC service, or the adapter directly). Shown when the TV can be reached over CEC: an AMD card\'s HDMI or CEC-capable adapter, or a USB-CEC adapter in the TV\'s cable (any eGPU, NVIDIA too). Remote part based on cec-mote by xXJSONDeruloXx.', checked: !!trm?.cec_remote, onChange: (v) => run(async () => { const r = await setTvOption("cec_remote", v); setTrm(await getTvRemote()); return r; }) }) }), (trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake) && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setCecAdv(!cecAdv), children: (cecAdv ? "▾" : "▸") + " CEC advanced" }) }), (trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake) && cecAdv && (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Don't turn the TV on when the device wakes", description: "Off by default. Valve's CEC service turns the TV on every time the device wakes from sleep, also when a phone starting Remote Play or another stream wakes it. This stops that; choosing the TV for Game Mode and the TV remote still turn it on.", checked: !!trm?.no_wake_tv, onChange: (v) => run(async () => { const r = await setTvOption("no_wake_tv", v); setTrm(await getTvRemote()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Don't let the TV put the device to sleep", description: "Off by default. With Steam's CEC settings, the TV or monitor going to standby puts the device to sleep, also on the desktop while sleep is blocked there. This stops that; the device still sleeps on its own settings.", checked: !!trm?.no_tv_sleep, onChange: (v) => run(async () => { const r = await setTvOption("no_tv_sleep", v); setTrm(await getTvRemote()); return r; }) }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "Keep the TV off during Steam Link and Moonlight streams", description: "Off by default. A Home press sent from Steam Link or Moonlight wakes the TV like a press on the device. While a stream runs, Valve's CEC service is paused, so nothing turns the TV on; it comes back when the stream ends.", checked: !!trm?.stream_no_wake, onChange: (v) => run(async () => { const r = await setTvOption("stream_no_wake", v); setTrm(await getTvRemote()); return r; }) }) })] })), trm?.cec_here && trm?.cec_hint && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8 }, children: `Your TV: ${trm.cec_hint}. Without it the TV answers but ignores TV on, input and volume over CEC.` }) }), (trm?.nv_cec?.nvidia && !nvb && tr?.current !== "gtx10") && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ToggleField, { label: "NVIDIA CEC (DisplayPort adapter)", description: `Off by default. Lets the NVIDIA card carry HDMI-CEC through a CEC-capable DisplayPort-to-HDMI adapter (EGPU Buddy's patched driver), so "TV remote (CEC)" works on NVIDIA too. Takes effect the next time the eGPU is plugged in.${trm?.nv_cec?.loaded ? " Active now." : ""}${trm?.nv_cec?.rebuild === "running" ? " Driver rebuild running…" : trm?.nv_cec?.rebuild === "done" ? " Driver rebuilt with CEC." : trm?.nv_cec?.rebuild === "failed" ? " The driver rebuild failed: see /var/log/egpu-driver-rebuild.log." : ""}`, checked: !!trm?.nv_cec?.on, onChange: setNvCec }) }), vramRows()] })), tab === "tv" && (SP_JSX.jsxs(DFL.PanelSection, { title: "TV controls", children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("up")), children: "Volume up" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("down")), children: "Volume down" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("mute")), children: "Mute" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("on")), children: "TV on" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("off")), children: "TV off" }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs(DFL.ButtonItem, { layout: "below", disabled: lock, onClick: () => run(() => tvKey("input")), children: ["Switch TV to the ", nvb ? "GPU" : "eGPU"] }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "11px", opacity: 0.75 }, children: trm?.routes.includes("cec") ? "Through CEC (SteamOS's CEC service)." : "Over the network (paired LG TV)." }) }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setTab("main"), children: "Back" }) })] }))] }));
}
const getUiStyle = callable("get_ui_style");
const saveUiStyle = callable("set_ui_style");
const look = { v: "", subs: new Set() };
const showLook = (v) => { look.v = v; look.subs.forEach((f) => f()); };
const setLook = async (v) => {
    const r = await saveUiStyle(v).catch((e) => ({ ok: false, message: `${e}` }));
    if (r.ok)
        showLook(v);
    else
        toaster.toast({ title: appName(), body: r.message });
    return r;
};
const PAGE = "/egpu-buddy", MORE = "/egpu-buddy-more";
let fullPages = false; // set when the plugin loads
const PAGE_NEEDS = { overview: ["details", "card"], screens: ["live"], graphics: ["gfx", "card", "gk"], handheld: ["gk", "awake"], settings: [],
    tv: [], lab: ["lab", "vram"], help: ["mm"], shaders: ["shaders"], presets: ["gk"], experiments: ["lab"], undervolt: [], perf: ["lab"], driver: ["drv"] };
const MORE_TITLE = { tv: "TV settings", lab: "Lab", help: "Help and support report", shaders: "Shader caches", presets: "Settings files", experiments: "Game experiments", undervolt: "Undervolt", perf: "Performance Lab", driver: "Driver Lab" };
const openFull = (id) => { DFL.Navigation.CloseSideMenus(); DFL.Navigation.Navigate(id in MORE_TITLE ? `${MORE}/${id}` : `${PAGE}/${id}`); };
const SMALL = { fontSize: "13px", opacity: 0.8 };
const Sec = ({ title, children }) => (SP_JSX.jsxs(DFL.DialogControlsSection, { children: [title && SP_JSX.jsx(DFL.DialogControlsSectionHeader, { children: title }), children] }));
const Btn = ({ children, onClick, disabled }) => (SP_JSX.jsx(DFL.DialogButton, { style: { width: "auto", minWidth: 0, padding: "8px 16px", fontSize: "14px", whiteSpace: "nowrap" }, disabled: disabled, onClick: onClick, children: children }));
// a row with one or more buttons: left / right moves between them
const Act = ({ label, desc, children }) => (SP_JSX.jsx(DFL.Field, { label: label, description: desc, childrenContainerWidth: "max", children: SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px", justifyContent: "flex-end" }, children: children }) }));
const Go = ({ label, desc, note, onClick }) => SP_JSX.jsx(Act, { label: label, desc: desc, children: SP_JSX.jsx(Btn, { onClick: onClick, children: note ? `${note}  ›` : "Open  ›" }) });
// text that can be longer than the screen: the controller can stop on it, so the page scrolls to it
const Log = ({ text }) => SP_JSX.jsx(DFL.Focusable, { onActivate: () => { }, style: { fontSize: "12px", whiteSpace: "pre-wrap", opacity: 0.85, padding: "8px" }, children: text });
const Stats = ({ items }) => (SP_JSX.jsx("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px", margin: "8px 0" }, children: items.filter(([, v]) => v).map(([k, v]) => SP_JSX.jsxs("div", { style: { background: "rgba(255,255,255,0.05)", borderRadius: "4px", padding: "8px 12px" }, children: [SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.65 }, children: k }), SP_JSX.jsx("div", { style: { fontSize: "17px" }, children: v })] }, k)) }));
const mhz = (x) => (x || "?").replace(/mhz/i, " MHz");
const FPS = [0, 30, 40, 45, 60, 72, 90, 120, 144].map((f) => ({ data: f, label: f ? `${f} FPS` : "Off" }));
const attachedNow = (c) => !!(c.s?.game_mode && (c.s.on_egpu || c.s.egpu_handheld));
const SEEN = "egpu-buddy-screens";
const seenScreens = (s) => {
    try {
        if (s.present && s.displays.length) {
            localStorage.setItem(SEEN, JSON.stringify({ displays: s.displays, handheld_displays: [] }));
            return s;
        }
        const v = JSON.parse(localStorage.getItem(SEEN) ?? "");
        if (Array.isArray(v.displays))
            return v;
    }
    catch { /* nothing seen yet */ }
    return { displays: [], handheld_displays: [] };
};
// one card per screen Game Mode can use, with what the earlier look showed (picture, exact model, mode, settings button),
// the one in use marked. Side panel: one below the other. Full page: three beside each other
const Tiles = ({ c, small }) => {
    const { s, su } = c;
    if (!s || c.nvb)
        return null;
    const live = attachedNow(c), from = live ? s : { ...s, ...seenScreens(s) }, now = live ? s.output.split(",")[0] : "eDP-1", all = screenTargets(from, live ? c.tvWakes : true), n = small ? 1 : 3, rows = [];
    for (let i = 0; i < all.length; i += n)
        rows.push(all.slice(i, i + n));
    const mode = (d) => (d ?? "").replace(/(\d+)x(\d+)/, "$1 × $2");
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [rows.map((r, i) => SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px", margin: "8px 0" }, children: r.map((t) => {
                    const on = t.name === now, photo = t.photo, hh = t.name === "eDP-1", d = [...from.displays, ...(from.handheld_displays ?? [])].find((x) => x.name === t.name);
                    const info = mode(hh ? s.panel?.replace(/^eDP-\d+ · /, "") : d?.detail);
                    const note = on ? "In use now" : !live ? "Needs the eGPU" : hh ? "Games still run on the eGPU" : d?.state === "off" ? "Off: choosing it turns it on" : d?.state === "standby" ? "Asleep" : d?.state === "other-input" ? "On another input" : t.xr ? "XR glasses · games run on the eGPU" : "";
                    return (SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { position: "relative", flex: 1, minWidth: 0 }, children: [SP_JSX.jsxs(DFL.DialogButton, { disabled: !on && (c.gameUp || !live), onClick: () => { if (!on)
                                    c.askScreen(t); }, style: { width: "100%", height: "100%", minWidth: 0, padding: "10px 8px", border: `2px solid ${on ? "#1a9fff" : "transparent"}`, textAlign: "center", whiteSpace: "normal" }, children: [SP_JSX.jsx("div", { style: { minHeight: small ? "45px" : `${90 / (hh ? 1.15 : 1.6)}px`, display: "flex", alignItems: "center", justifyContent: "center", zoom: small || hh ? 1.15 : 1.6 }, children: photo ? SP_JSX.jsx(Pic, { ...photo, width: 96, minH: 40 }) : SP_JSX.jsx("span", { dangerouslySetInnerHTML: { __html: t.icon } }) }), SP_JSX.jsx("div", { style: { fontSize: "14px", lineHeight: 1.3, marginTop: "4px" }, children: hh ? HH_NAME || "Handheld screen" : t.label }), info && SP_JSX.jsx("div", { style: { fontSize: small ? "12px" : "11px", lineHeight: 1.35, opacity: 0.85 }, children: info }), note && SP_JSX.jsx("div", { style: { fontSize: "11px", lineHeight: 1.35, opacity: on ? 1 : 0.65, color: on ? "#59bf40" : undefined }, children: note })] }), live && !hh && su?.installed_vendor !== "amd" && c.gear(t.name, t.label, { position: "absolute", top: "6px", right: "6px" })] }, t.name));
                }) }, i)), !live && SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.8, marginBottom: "8px" }, children: s.present ? "Attach the eGPU to play on another screen." : "Connect the eGPU to play on another screen." })] }));
};
// attached: Safe Detach. Plugged in but not in use: both, as either can be wanted. Not plugged in: Attach
const AttachOrDetach = ({ c }) => {
    const { s } = c, can = !!s?.game_mode && !c.gameUp, used = !!(s?.present && (s.on_egpu || s.egpu_handheld)), B = { flex: 1, minWidth: 0 };
    return (SP_JSX.jsxs(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px" }, children: [!used && SP_JSX.jsx(DFL.DialogButton, { style: B, disabled: !can, onClick: c.askAttach, children: "Attach eGPU" }), s?.present && SP_JSX.jsx(DFL.DialogButton, { style: B, disabled: !can, onClick: c.askDetach, children: "Safe Detach" })] }));
};
const headline = (c) => {
    const { s, tel, amdCard: a } = c;
    if (!s)
        return { on: false, line: "Loading…", sub: "" };
    const name = gpuName(tel["name"]) || a.name || s.dock || "";
    const on = c.nvb ? !!s.driver_loaded : s.present && (s.on_egpu || !!s.egpu_handheld);
    return { on, line: c.nvb ? name || "NVIDIA GPU" : stateLine(s), sub: [c.nvb ? "" : name, tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : "", Number(tel["power.draw"]) ? `${Math.round(Number(tel["power.draw"]))} W` : ""].filter(Boolean).join(" · ") };
};
const Head = ({ c }) => {
    const h = headline(c);
    return (SP_JSX.jsxs("div", { style: { padding: "8px 12px", background: "rgba(255,255,255,0.05)", borderRadius: "4px" }, children: [SP_JSX.jsxs("div", { style: { fontSize: "15px" }, children: [SP_JSX.jsx("span", { style: { color: h.on ? "#59bf40" : "#8b929a" }, children: "\u25CF" }), " ", h.line] }), h.sub && SP_JSX.jsx("div", { style: { fontSize: "12px", opacity: 0.7 }, children: h.sub })] }));
};
const LookSwitch = () => SP_JSX.jsx(DFL.ToggleField, { label: "New look", description: "Off: the earlier single side panel. Nothing else changes.", checked: look.v !== "classic", onChange: async (v) => { const r = await setLook(v ? "new" : "classic"); if (r.ok && !v)
        toaster.toast({ title: appName(), body: "The earlier look is back. The switch is in Setup & updates." }); } });
const LiveRows = ({ c, short }) => {
    const { live } = c;
    if (!live?.available)
        return null;
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.DropdownItem, { label: "Frame limit", selectedOption: live.fps ?? 0, rgOptions: FPS, onChange: (o) => c.setLiveNow("fps", o.data) }), SP_JSX.jsx(DFL.ToggleField, { label: "Variable refresh rate", description: short ? undefined : "Asks to keep it; without an answer it switches back in 15 seconds", checked: !!live.vrr, onChange: c.setVrr }), !short && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.ToggleField, { label: "Allow tearing", description: "Vertical sync off for the whole screen", checked: !!live.tearing, onChange: (v) => c.setLiveNow("tearing", v ? 1 : 0) }), SP_JSX.jsx(DFL.SliderField, { label: "Upscaling sharpness", description: "With Steam's FSR or NIS scaling filter. 0 is sharpest", value: live.sharpness ?? 2, min: 0, max: 20, step: 1, showValue: true, onChange: (v) => c.setLiveNow("sharpness", v) })] })] }));
};
const AwakeRow = ({ c, short }) => {
    const { awake } = c;
    if (!awake)
        return null;
    return SP_JSX.jsx(DFL.ToggleField, { label: "Keep awake", disabled: !awake.egpu && !awake.enabled, checked: awake.enabled, description: short ? undefined : `While the eGPU is plugged in, the device never goes to sleep by itself. The Sleep button still works.${awake.enabled && !awake.egpu ? " Paused: no eGPU plugged in." : ""}`, onChange: c.setAwakeNow });
};
const TvRemoteRow = ({ c }) => {
    const { trm } = c, gpu = c.nvb ? "GPU" : "eGPU";
    return !trm?.routes.length ? null : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px", margin: "8px 0" }, children: [["Volume −", "down"], ["Volume +", "up"], ["Mute", "mute"], ["TV on", "on"], ["TV off", "off"], [`Use ${gpu}`, "input"]].map(([l, k]) => SP_JSX.jsx(DFL.DialogButton, { style: { flex: 1, minWidth: 0, padding: "10px 4px", fontSize: "14px" }, onClick: () => c.run(() => tvKey(k)), children: l }, k)) }), SP_JSX.jsx("div", { style: SMALL, children: trm.routes.includes("cec") ? "Through the cable (CEC)." : "Over the network (paired LG TV)." })] }));
};
const tvOpt = (c, key) => (v) => c.run(async () => { const r = await setTvOption(key, v); c.setTrm(await getTvRemote()); return r; });
const keepOpt = (c, key) => (v) => c.run(async () => { const r = await setGpuKeep(key, v); const g = await getGpuKeep(); c.setGk(g); await tabPrefs(g); return r; });
const padOpt = (c, key, on, off) => (v) => c.run(async () => { const r = await setTouchpadOption(key, v ? on : off); c.setTpad(await getTouchpad()); return r; });
// one line per NVIDIA / AMD setting; the classic look keeps the longer texts
const SHORT = { low_latency: "Fewer frames waiting (DirectX 9-12). Ultra: DirectX 11 games, needs a recent Proton", power: "Instant. Holds the GPU clock up while a game runs", vsync: "Tearing in Game Mode also needs Allow tearing",
    fps_limit: "DirectX 9-12 games. Steam's own limit works too; the lower one wins", aniso: "", sharpen: "Vulkan and OpenGL games", shader_cache: "Larger means less stutter in big games", gl_threaded: "OpenGL games only",
    anti_lag: "DirectX 9-11. Anti-Lag 2: games that have it built in", fsr4: "Games with FSR 3.1 get FSR 4 instead", afmf: "Doubles the frames shown. Best with 60 or more real FPS; adds a little latency", afmf_search: "High follows fast motion better, at a little more GPU cost" };
const GameBanner = ({ g, amd }) => {
    if (!g?.running)
        return null;
    const st = Object.values(g.settings ?? {}), on = st.filter((x) => x.state === "active").length, set = st.filter((x) => x.state !== "default").length;
    return SP_JSX.jsxs("div", { style: { fontSize: "13px", padding: "8px 12px", marginBottom: "8px", borderRadius: "4px", background: amd ? "#57301a" : "#1a3a57", border: `1px solid ${amd ? "#ff6a1a" : "#1a9fff"}` }, children: [SP_JSX.jsxs("b", { children: ["Running: ", g.game] }), " \u00B7 ", set ? `${on} of ${set} changed setting${set > 1 ? "s" : ""} active` : "every setting is on its default", ". A change applies the next time the game starts."] });
};
const PARTS = {
    overview: (c) => {
        const { s, tel, su, amdCard: a, ad, usb4 } = c;
        const W = (k) => Math.round(Number(tel[k]));
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(Sec, { children: [SP_JSX.jsx(Head, { c: c }), !c.nvb && SP_JSX.jsx("div", { style: { marginTop: "8px" }, children: SP_JSX.jsx(AttachOrDetach, { c: c }) }), c.gmRow(), c.gameUp && !c.nvb && SP_JSX.jsx("div", { style: { ...SMALL, color: "#f0b429", marginTop: "6px" }, children: "A game is running. Exit it first to switch screens, attach or detach the eGPU." })] }), !c.nvb && SP_JSX.jsx(Sec, { title: "Play on", children: SP_JSX.jsx(Tiles, { c: c }) }), s?.present && SP_JSX.jsxs(Sec, { title: "Right now", children: [SP_JSX.jsx(Stats, { items: [["GPU load", tel["utilization.gpu"] ? `${tel["utilization.gpu"]} %` : ""], ["Temperature", tel["temperature.gpu"] || a.temp ? `${tel["temperature.gpu"] || a.temp} °C` : ""],
                                ["Power", tel["power.draw"] ? `${W("power.draw")}${Number.isFinite(W("power.limit")) ? ` / ${W("power.limit")}` : ""} W` : a.power ? `${a.power} W` : ""],
                                ["Video memory", tel["memory.used"] ? `${(Number(tel["memory.used"]) / 1024).toFixed(1)} / ${Math.round(Number(tel["memory.total"]) / 1024)} GB` : ""],
                                ["Core / memory clock", tel["clocks.gr"] ? `${tel["clocks.gr"]} / ${tel["clocks.mem"]} MHz` : a.sclk ? `${mhz(a.sclk)} / ${mhz(a.mclk)}` : ""], ["Fan", Number.isFinite(Number(tel["fan.speed"] || NaN)) ? `${tel["fan.speed"]} %` : ""],
                                ["PCIe", s.link.speed ? `${s.link.speed} x${s.link.width}` : ""], ["USB4 link", !c.nvb && ad?.usb4 && usb4.total !== undefined ? `${usb4.total} Gb/s${usb4.slow ? " (slow)" : ""}` : ""]] }), !c.nvb && ad?.usb4 && usb4.slow && SP_JSX.jsx("div", { style: { ...SMALL, color: "#e3a33b" }, children: "The USB4 link is slow: check the cable or port." })] }), s && SP_JSX.jsxs(Sec, { title: "Details", children: [s.dock && SP_JSX.jsx(DFL.Field, { label: "Dock", focusable: true, children: s.dock }), s.present && SP_JSX.jsx(DFL.Field, { label: "Driver", focusable: true, children: su?.installed_vendor === "amd" ? (s.driver_loaded ? "loaded" : "not loaded") : s.driver_loaded ? `NVIDIA ${tel["driver_version"] ?? ""}` : "not loaded" }), (c.scr ?? []).map((x) => SP_JSX.jsx(DFL.Field, { focusable: true, label: x.name || x.connector, children: [screenState[x.state], x.connector.startsWith("HDMI") ? "HDMI" : x.connector.startsWith("DP") ? "DisplayPort" : x.connector].filter(Boolean).join(" · ") }, x.connector)), SP_JSX.jsx(DFL.Field, { label: "Sound goes to", focusable: true, children: audioName(s.audio_sink, s.bdf).replace(/^eGPU/, c.nvb ? "GPU" : "eGPU") || "?" }), !c.nvb && !!s.resets?.count && SP_JSX.jsx(DFL.Field, { label: "Resets", focusable: true, description: SP_JSX.jsxs(SP_JSX.Fragment, { children: ["This device was reset by its hardware ", s.resets.count === 1 ? "once" : `${s.resets.count} times`, " while the eGPU was connected (last: ", s.resets.last, "). Always use Safe Detach before unplugging."] }) }), c.scr?.some((x) => x.ddc) && SP_JSX.jsx(Act, { label: "A screen stays dark", desc: "Wakes a connected screen that shows no picture", children: SP_JSX.jsx(Btn, { onClick: () => c.run(async () => { const r = await wakeScreens(); getScreens().then(c.setScr).catch(() => { }); return r; }), children: "Wake screens" }) })] })] }));
    },
    screens: (c, open) => {
        const { s, su, gr, sui, live } = c, t = s && !c.nvb && s.present && s.game_mode ? screenTargets(s, c.tvWakes) : [];
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [!c.nvb && SP_JSX.jsx(Sec, { title: "Play on", children: SP_JSX.jsx(Tiles, { c: c }) }), (!!t.length || gr) && SP_JSX.jsxs(Sec, { title: "Resolution", children: [gr && SP_JSX.jsx(DFL.ToggleField, { label: "Best resolution and refresh rate on every screen", description: "Games also start at the size of the screen. Games you set yourself are left alone", checked: gr.enabled, onChange: c.setBestRes }), !!t.length && SP_JSX.jsx("div", { style: { ...SMALL, marginTop: "8px" }, children: "XR glasses on the handheld's USB-C show your eGPU games, without an adapter on the eGPU." })] }), live?.available && SP_JSX.jsx(Sec, { title: "Picture: instant, also in a running game", children: SP_JSX.jsx(LiveRows, { c: c }) }), sui?.available && su?.installed_vendor !== "amd" && SP_JSX.jsx(Sec, { title: "Steam menu", children: SP_JSX.jsx(DFL.ToggleField, { label: "Big Art menu fix", description: "Removes the black bar beside the main menu on an NVIDIA GPU. Restarts Game Mode", checked: !!sui.enabled, onChange: c.setBigArt }) }), SP_JSX.jsxs(Sec, { title: "TV", children: [SP_JSX.jsx(TvRemoteRow, { c: c }), SP_JSX.jsx(Go, { label: "TV settings", desc: "Turn the TV on and off with the device, volume, pairing", onClick: () => open("tv") })] }), !t.length && !live?.available && SP_JSX.jsxs("div", { style: SMALL, children: ["More picture options show here while the ", c.nvb ? "GPU" : "eGPU", " is attached in Game Mode."] })] }));
    },
    graphics: (c) => {
        const { su, nv, amd, ags, gs } = c;
        if (!su)
            return null;
        if (!su.installed_version)
            return SP_JSX.jsx("div", { style: SMALL, children: "Graphics settings show here after the installation (see Settings)." });
        if (su.installed_vendor === "amd")
            return !amd?.available ? SP_JSX.jsx("div", { style: SMALL, children: amd ? "Not installed yet: update EGPU Buddy (Settings)." : "Loading…" }) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(GameBanner, { g: ags, amd: true }), SP_JSX.jsx(Sec, { children: AMD_ROWS.filter((r) => r.key !== "afmf_search" || (c.amdCur.afmf ?? "off") !== "off").map((r) => SP_JSX.jsxs("div", { children: [SP_JSX.jsx(DFL.DropdownItem, { label: r.label, description: SHORT[r.key] || undefined, selectedOption: c.amdCur[r.key] ?? r.opts[0][0], rgOptions: r.opts.filter(([d]) => d !== "al2" || amd.al2 || c.amdCur[r.key] === "al2").map(([d, l]) => ({ data: d, label: l })), onChange: (o) => c.saveAmd({ ...c.amdCur, [r.key]: o.data }) }), ags?.running && SP_JSX.jsx(GameState, { st: ags.settings?.[r.key] })] }, r.key)) }), c.amdExtraRows(), SP_JSX.jsxs(Sec, { children: [SP_JSX.jsxs(Act, { label: "All settings", desc: "Saved at once, used at the next game start. Only games on the AMD eGPU get them", children: [SP_JSX.jsx(Btn, { onClick: () => c.saveAmd({ ...(amd.defaults ?? {}) }), children: "Restore defaults" }), amd.enabled && SP_JSX.jsx(Btn, { onClick: () => c.run(async () => { const r = await amdOff(); c.setAmdEdit(null); c.setAmdS(await getAmd()); return r; }), children: "Turn off completely" })] }), amd.afmf?.ours && (c.amdCur.afmf ?? "off") === "off" && SP_JSX.jsx(Act, { label: "Fluid Motion Frames", desc: "Installed, not in use", children: SP_JSX.jsx(Btn, { onClick: () => c.run(async () => { const r = await amdAfmf(false); c.setAmdS(await getAmd()); return r; }), children: "Remove" }) }), SP_JSX.jsx("div", { style: { ...SMALL, marginTop: "8px" }, children: "Experimental. A game's own launch options and dxvk.conf always win." })] })] }));
        return !nv?.available ? SP_JSX.jsx("div", { style: SMALL, children: nv ? "Not installed yet: see Settings." : "Loading…" }) : (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(GameBanner, { g: gs }), SP_JSX.jsx(Sec, { children: NV_ROWS.map((r) => SP_JSX.jsxs("div", { children: [SP_JSX.jsx(DFL.DropdownItem, { label: r.label, description: SHORT[r.key] || undefined, selectedOption: c.nvCur[r.key] ?? r.opts[0][0], rgOptions: r.opts.map(([d, l]) => ({ data: d, label: l })), onChange: (o) => c.saveNv({ ...c.nvCur, [r.key]: o.data }) }), gs?.running && SP_JSX.jsx(GameState, { st: gs.settings?.[r.key] })] }, r.key)) }), c.nvExtraRows(), SP_JSX.jsxs(Sec, { children: [SP_JSX.jsxs(Act, { label: "All settings", desc: `Saved at once, used at the next game start.${c.nvb ? "" : " Only games on the eGPU get them"}`, children: [SP_JSX.jsx(Btn, { onClick: () => c.saveNv({ ...(nv.defaults ?? {}) }), children: "Restore defaults" }), nv.enabled && SP_JSX.jsx(Btn, { onClick: () => c.run(async () => { const r = await nvidiaOff(); c.setNv(await getNvidia()); c.setNvEdit(null); return r; }), children: "Turn off completely" })] }), !!nv.games?.length && SP_JSX.jsxs("div", { style: { ...SMALL, marginTop: "8px" }, children: [nv.games.length, " game(s) ship their own dxvk.conf, which wins: ", nv.games.map((g) => g.game + (g.overridden.length ? ` (own ${g.overridden.join(", ")})` : "")).join(" · ")] }), SP_JSX.jsx("div", { style: { ...SMALL, marginTop: "8px" }, children: "Experimental. A game's own launch options and dxvk.conf always win." })] })] }));
    },
    power: (c) => {
        const { s, su, tel, amd, amdCard: a } = c, isAmd = su?.installed_vendor === "amd";
        return (SP_JSX.jsx(SP_JSX.Fragment, { children: isAmd ? SP_JSX.jsxs(Sec, { title: "Power and clocks", children: [c.amdCaps.length > 1 && SP_JSX.jsx(DFL.DropdownItem, { label: "Power limit", description: `Instant, ${a.cap_min}-${a.cap_max} W. Back to ${a.cap_default ?? "?"} W when the card is unplugged or the device restarts`, selectedOption: a.cap, rgOptions: c.amdCaps.map((w) => ({ data: w, label: `${w} W${w === a.cap_default ? " (default)" : ""}` })), onChange: (o) => c.run(async () => { const r = await setAmdCap(o.data); c.setAmdS(await getAmd()); return r; }) }), a.name ? SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.Field, { label: "Smart Access Memory", focusable: true, children: (a.bar_mb ?? 0) > 256 ? `On · ${Math.round((a.bar_mb ?? 0) / 1024)} GB window` : `Off · ${a.bar_mb ?? "?"} MB window` }), SP_JSX.jsxs(DFL.Field, { label: "Clock / memory", focusable: true, children: [mhz(a.sclk), " / ", mhz(a.mclk)] }), SP_JSX.jsxs(DFL.Field, { label: "Temperature \u00B7 power", focusable: true, children: [a.temp ?? "?", " \u00B0C \u00B7 ", a.power ?? "?", " W"] })] })
                        : SP_JSX.jsx("div", { style: SMALL, children: amd ? "No AMD eGPU attached: its power limit and readings show here when it is." : "Loading…" })] })
                : c.controlsOk && c.plOk && !c.xg ? SP_JSX.jsxs(Sec, { title: "Power and clocks", children: [SP_JSX.jsx(Stats, { items: [["Power", tel["power.draw"] ? `${Math.round(Number(tel["power.draw"]))} W` : ""], ["Temperature", tel["temperature.gpu"] ? `${tel["temperature.gpu"]} °C` : ""], ["Core clock", tel["clocks.gr"] ? `${tel["clocks.gr"]} MHz` : ""], ["Fan", Number.isFinite(Number(tel["fan.speed"] || NaN)) ? `${tel["fan.speed"]} %` : ""]] }), SP_JSX.jsx(DFL.SliderField, { label: "Power limit (W)", description: "Less power means less heat and noise", value: c.plNow, min: c.plMin, max: c.plMax, step: c.plStep, showValue: true, onChange: c.setPl }), SP_JSX.jsx(DFL.SliderField, { label: "Core clock offset (MHz)", value: c.off, min: -300, max: 300, step: 15, showValue: true, onChange: c.setOff }), SP_JSX.jsxs(Act, { label: "Changes", desc: "Nothing changes until you press Apply", children: [SP_JSX.jsx(Btn, { onClick: () => c.run(async () => { const x = await setPowerLimit(c.plNow); if (!x.ok)
                                        return x; const y = await setCoreOffset(c.off); return y.ok ? { ok: true, message: `${x.message} ${y.message}` } : y; }), children: "Apply" }), SP_JSX.jsx(Btn, { onClick: () => { c.setOff(0); c.setPl(null); c.setClk(null); c.run(resetClocks); }, children: "Reset clocks" })] })] })
                    : s?.present ? SP_JSX.jsxs(SP_JSX.Fragment, { children: [c.xg && s.driver_loaded && SP_JSX.jsx(DFL.PanelSection, { title: "XG Mobile", children: c.xgRows() }), c.powerRows()] })
                        : SP_JSX.jsxs("div", { style: SMALL, children: ["Power and clock controls show here while the ", c.nvb ? "GPU is in use" : "eGPU is attached", "."] }) }));
    },
    games: (c, open) => {
        const { gk } = c;
        return !gk?.available || c.nvb ? null : (SP_JSX.jsxs(Sec, { title: "eGPU and handheld kept apart", children: [SP_JSX.jsx(DFL.ToggleField, { label: "Keep each GPU's shaders", description: "Stops Steam from preparing them again after every switch. From the next Game Mode start. Still being tested", checked: gk.shader_keep, onChange: keepOpt(c, "shader_keep") }), SP_JSX.jsx(Go, { label: "Shader caches", desc: "See the size per game and delete what you don't need", onClick: () => open("shaders") }), SP_JSX.jsx(DFL.ToggleField, { label: "Different game settings per GPU", description: "For example High on the eGPU and Low on the handheld. Still being tested", checked: gk.game_presets_on, onChange: keepOpt(c, "game_presets_on") }), gk.game_presets_on && SP_JSX.jsx(Go, { label: "Settings files", desc: "The files that are swapped at each switch", note: `${gk.presets.length} file${gk.presets.length === 1 ? "" : "s"}`, onClick: () => open("presets") })] }));
    },
    handheld: (c) => {
        const { tpad, lpad, gk } = c;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [c.awake && SP_JSX.jsx(Sec, { title: "Sleep", children: SP_JSX.jsx(AwakeRow, { c: c }) }), SP_JSX.jsxs(Sec, { title: "Touchpad", children: [SP_JSX.jsx(DFL.ToggleField, { label: "Handheld screen as touchpad", description: `While you use another screen, the dark handheld screen moves the pointer.${tpad?.active ? " Active now." : ""}`, checked: !!tpad?.enabled, onChange: (v) => c.run(async () => { const r = await setTouchpad(v); c.setTpad(await getTouchpad()); return r; }) }), tpad?.enabled && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.SliderField, { label: "Speed", value: tpad.speed ?? 2, min: 0.5, max: 4, step: 0.25, showValue: true, editableValue: false, onChange: (v) => { c.setTpad({ ...tpad, speed: v }); clearTimeout(tpSpeedT); tpSpeedT = setTimeout(() => setTouchpadOption("speed", v.toFixed(2)), 600); } }), SP_JSX.jsx(DFL.ToggleField, { label: "Invert scroll direction", checked: !!tpad.invert, onChange: padOpt(c, "invert", "on", "off") }), SP_JSX.jsx(DFL.ToggleField, { label: "Three-finger drag", description: "Off: double tap to drag instead", checked: tpad.three !== false, onChange: padOpt(c, "drag", "three", "tap") }), SP_JSX.jsx(DFL.ToggleField, { label: "Keep the screen on for touch", description: "For touchscreens that stop working while their screen is off: shows a dark picture instead", checked: !!tpad.keep_screen, onChange: padOpt(c, "keepscreen", "on", "off") })] }), lpad?.available && SP_JSX.jsx(DFL.ToggleField, { label: "Legion Go 2 controller touchpad in Game Mode", description: "Moves the pointer, with tap to click", checked: !!lpad.enabled, onChange: (v) => c.run(async () => { const r = await setLegionPad(v); c.setLpad(await getLegionPad()); return r; }) })] }), !c.nvb && gk?.available && SP_JSX.jsxs(Sec, { title: "Quick Access menu", children: [SP_JSX.jsx(DFL.ToggleField, { label: "EGPU Buddy has its own icon", description: "It also stays in Decky's list", checked: gk.qam_tab, onChange: keepOpt(c, "qam_tab") }), gk.qam_tab && SP_JSX.jsx(DFL.ToggleField, { label: "Only while an eGPU is attached", checked: gk.qam_tab_egpu_only, onChange: keepOpt(c, "qam_tab_egpu_only") })] })] }));
    },
    updates: (c) => {
        const { su, up, tr, vers, s } = c, wait = !!su?.busy, drvWait = !!tr?.running || wait || c.gameUp || !s?.game_mode;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(Sec, { title: appName(), children: [SP_JSX.jsxs(DFL.Field, { label: "Installed", focusable: true, children: [su?.installed_version || "not installed", up ? (up.available ? ` · ${up.available} available` : up.checked ? " · up to date" : "") : ""] }), SP_JSX.jsx(DFL.ToggleField, { label: "Automatic updates", description: "Installs new versions by itself when no game is running", checked: !!up?.auto_update, onChange: (v) => c.run(() => setAutoUpdate(v)) }), SP_JSX.jsxs(Act, { label: "Check for updates", desc: up?.last_error || undefined, children: [SP_JSX.jsx(Btn, { disabled: wait, onClick: () => c.run(() => checkUpdate(false)), children: "Check now" }), SP_JSX.jsx(Btn, { onClick: () => DFL.showModal(SP_JSX.jsx(NotesModal, {})), children: up?.available ? "What's new" : "Release notes" })] }), su?.installed_version && !vers && SP_JSX.jsx(Act, { label: "Install another version", desc: "One of the last five", children: SP_JSX.jsx(Btn, { disabled: wait, onClick: () => { getVersions().then(c.setVers).catch(() => { }); }, children: "Choose" }) }), vers && !vers.versions.length && SP_JSX.jsx(DFL.Field, { label: "Install another version", focusable: true, children: "No other versions yet" }), vers && !!vers.versions.length && SP_JSX.jsx(DFL.DropdownItem, { label: "Install another version", description: "Replaces the system files and the plugin; the NVIDIA driver is not changed", disabled: wait, selectedOption: "", rgOptions: [{ data: "", label: "Choose a version" }, ...vers.versions.map((v) => ({ data: v, label: v }))], onChange: (o) => { const v = String(o.data); if (v)
                                DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Install ${v}?`, strDescription: `EGPU Buddy ${v} replaces ${vers.installed}: system files and plugin. The NVIDIA driver is not changed. Takes a minute or two; the plugin reloads.`, strOKButtonText: "Install", strCancelButtonText: "Cancel", onOK: () => c.run(() => installVersion(v)) })); } }), su?.slow_build && SP_JSX.jsx("div", { style: { ...SMALL, marginTop: "8px" }, children: "After a SteamOS update EGPU Buddy carries its Game Mode fixes over by itself (about 10-15 minutes after the next start)." })] }), tr?.available && SP_JSX.jsxs(Sec, { title: "NVIDIA driver", children: [SP_JSX.jsx(DFL.Field, { label: "Running now", description: tr.current === "gtx10" ? "The GTX 10 series driver (testing). NVIDIA CEC and the Driver Lab need the main driver" : `Main driver: ${tr.main}`, focusable: true, children: tr.installed || "not installed" }), SP_JSX.jsx(DFL.Field, { label: "Supported cards", description: `GTX 10 with driver ${tr.gtx10} (testing)`, focusable: true, children: SERIES }), tr.fit && (tr.fit === "unsupported" ? SP_JSX.jsx(DFL.Field, { label: "Connected card", focusable: true, children: "Not supported" })
                            : SP_JSX.jsx(Act, { label: fitLine(tr), desc: "Built on this device, 10-20 minutes. The current one comes back by itself if it fails", children: SP_JSX.jsx(Btn, { disabled: drvWait, onClick: () => fitDialog(tr, undefined, c.run), children: "Install" }) })), (tr.current !== "main" || tr.main_update) && !tr.fit && !(tr.current === "gtx10" && tr.card) && SP_JSX.jsx(Act, { label: "Main driver", desc: "Built on this device, 10-20 minutes. The current one comes back by itself if it fails", children: SP_JSX.jsxs(Btn, { disabled: drvWait, onClick: c.askMain, children: ["Switch to ", tr.main] }) }), tr.current === "gtx10" || tr.fit ? null : tr.beta_ready && tr.current !== "beta" ? SP_JSX.jsx(Act, { label: "Beta driver", desc: "NVIDIA's newest with EGPU Buddy's patches. Not tested by EGPU Buddy yet", children: SP_JSX.jsxs(Btn, { disabled: drvWait, onClick: c.askBeta, children: ["Try ", tr.beta_ready] }) })
                            : SP_JSX.jsx(DFL.Field, { label: "Beta driver", description: tr.current === "beta" ? "In use now" : tr.beta ? `NVIDIA ${tr.beta} was found; ${tr.beta_class === "A" ? "it is being prepared" : tr.beta_class === "B" ? "it needs a review by hand" : "the patches do not carry over yet"}` : tr.watch ? "NVIDIA is checked for a newer driver every day" : "Driver Lab (below, under Lab) can check for a newer driver every day", focusable: true, children: tr.beta_now || tr.beta || "None" }), tr.current === "gtx10" && !!tr.back && !tr.fit && SP_JSX.jsx(Act, { label: "Previous driver", desc: "For RTX and GTX 16 cards. Put back without a download, a few minutes", children: SP_JSX.jsxs(Btn, { disabled: !!tr.running || c.gameUp || !s?.game_mode, onClick: c.askBack, children: ["Return to ", tr.back] }) }), tr.current === "main" && !!tr.back && /^620\./.test(tr.back) && tr.back !== tr.main && SP_JSX.jsx(Act, { label: "Previous driver", desc: "Put back without a download, a few minutes", children: SP_JSX.jsxs(Btn, { disabled: !!tr.running || c.gameUp || !s?.game_mode, onClick: c.askBack, children: ["Return to ", tr.back] }) }), tr.log && SP_JSX.jsx(Act, { label: "Driver log", children: SP_JSX.jsx(Btn, { onClick: () => c.setLogOpen(c.logOpen === "trial" ? "" : "trial"), children: c.logOpen === "trial" ? "Hide" : "Show" }) }), tr.log && c.logOpen === "trial" && SP_JSX.jsx(Log, { text: tr.log })] })] }));
    },
    settings: (c, open) => {
        const { su } = c, wait = !!su?.busy, inst = !!su?.installed_version, amdInst = su?.installed_vendor === "amd";
        const wrong = inst && !c.nvb && (amdInst ? su?.egpu_on_bus === "nvidia" : su?.egpu_on_bus === "amd" || su?.egpu_on_bus === "intel");
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [PARTS.updates(c, open), SP_JSX.jsxs(Sec, { title: "Installation", children: [SP_JSX.jsx(DFL.Field, { label: inst ? (c.behind ? "Installed, an update still has to finish" : "Installed") : "Not installed", focusable: true, description: [inst && !c.nvb ? `Set up for ${amdInst ? "an AMD / Intel" : "an NVIDIA"} eGPU` : c.nvb ? "NV GPU Buddy (experimental): for a built-in NVIDIA card" : "", su?.untested ? `Hardware: ${su.untested.split("\n").join("; ")}` : "", su?.cmdline_missing ? `Startup settings not active: ${su.cmdline_missing}` : ""].filter(Boolean).join(". ") }), wrong && SP_JSX.jsx("div", { style: { ...SMALL, color: "#ffb300" }, children: "The connected eGPU is another brand than this install. Change it below." }), inst ? SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(Act, { label: "Repair or reinstall", desc: "Safe to run again. Your settings stay", children: SP_JSX.jsx(Btn, { disabled: wait, onClick: () => amdInst ? c.installFor("amd") : c.confirmInstall("Reinstall / update", () => installSystem(false)), children: "Reinstall" }) }), !c.nvb && SP_JSX.jsx(Act, { label: "eGPU brand", desc: amdInst ? "NVIDIA builds its driver (several minutes)" : "AMD / Intel is in beta and removes the NVIDIA driver", children: SP_JSX.jsxs(Btn, { disabled: wait, onClick: () => c.installFor(amdInst ? "nvidia" : "amd"), children: ["Switch to ", amdInst ? "NVIDIA" : "AMD / Intel"] }) })] }) : SP_JSX.jsx(Act, { label: "Install", desc: "Asks which GPU type you use", children: SP_JSX.jsx(Btn, { disabled: wait || !!su?.unsupported, onClick: c.installClick, children: "Install" }) }), !!su?.kernel_choices?.length && SP_JSX.jsx(Act, { label: "Startup settings", desc: "What EGPU Buddy adds to the system start", children: SP_JSX.jsx(Btn, { disabled: wait, onClick: () => DFL.showModal(SP_JSX.jsx(KernelModal, { choices: su.kernel_choices, ok: "Apply" })), children: "Open  \u203A" }) }), su?.log && SP_JSX.jsx(Act, { label: "Install log", children: SP_JSX.jsx(Btn, { onClick: () => c.setLogOpen(c.logOpen === "setup" ? "" : "setup"), children: c.logOpen === "setup" ? "Hide" : "Show" }) }), su?.log && c.logOpen === "setup" && SP_JSX.jsx(Log, { text: su.log })] }), SP_JSX.jsxs(Sec, { title: "More", children: [SP_JSX.jsx(LookSwitch, {}), SP_JSX.jsx(Go, { label: "Help and support report", desc: "Send a report, find the cause of a problem, release notes", onClick: () => open("help") }), SP_JSX.jsx(Go, { label: "Lab", desc: "Experiments for the curious. All off until you turn them on", onClick: () => open("lab") })] }), inst && SP_JSX.jsx(Sec, { title: "Remove", children: SP_JSX.jsx(Act, { label: `Uninstall ${appName()}`, desc: "Puts the device back to how it was", children: SP_JSX.jsx(Btn, { disabled: wait, onClick: c.askUninstall, children: "Uninstall" }) }) })] }));
    },
};
const MORES = {
    tv: (c) => {
        const { tv, trm, nvb } = c, gpu = nvb ? "GPU" : "eGPU", more = !!(trm?.cec_remote || trm?.no_wake_tv || trm?.no_tv_sleep || trm?.stream_no_wake);
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsxs(Sec, { title: "Connection", children: [SP_JSX.jsx(DFL.ToggleField, { label: "TV control over the network", description: `Choosing the TV turns it on and picks the ${gpu}'s input. LG webOS TVs for now`, checked: !!tv?.enabled, onChange: (v) => c.run(() => setTvControl(v)) }), tv?.enabled && SP_JSX.jsx(Act, { label: "Paired TV", desc: tv.paired.length ? tv.paired.join(", ") : "None yet. Choose Allow on the TV when it asks", children: SP_JSX.jsx(Btn, { onClick: () => { c.setMsg("Choose Allow on the TV's prompt…"); c.run(pairTv); }, children: tv.paired.length ? "Pair again" : "Find and pair" }) }), (trm?.cec_here || trm?.cec_remote) && SP_JSX.jsx(DFL.ToggleField, { label: "TV remote through the cable (CEC)", description: trm?.cec_here && trm.cec_hint ? `Your TV: ${trm.cec_hint}` : "Volume, mute and input. Based on cec-mote by xXJSONDeruloXx", checked: !!trm?.cec_remote, onChange: tvOpt(c, "cec_remote") }), trm?.nv_cec?.nvidia && !nvb && c.tr?.current !== "gtx10" && SP_JSX.jsx(DFL.ToggleField, { label: "NVIDIA CEC", description: `Needs a DisplayPort-to-HDMI adapter that supports CEC. Used the next time the eGPU is plugged in.${trm.nv_cec.loaded ? " Active now." : ""}${trm.nv_cec.rebuild === "running" ? " Driver rebuild running…" : trm.nv_cec.rebuild === "failed" ? " The driver rebuild failed: send a support report." : ""}`, checked: !!trm.nv_cec.on, onChange: c.setNvCec })] }), (tv?.enabled || trm?.cec_remote || trm?.off_at_poweroff) && SP_JSX.jsxs(Sec, { title: "Turn the TV off", children: [(tv?.enabled || trm?.cec_remote) && !nvb && SP_JSX.jsx(DFL.ToggleField, { label: "At Safe Detach", description: "Not on a cable pull", checked: !!trm?.off_at_detach, onChange: tvOpt(c, "off_at_detach") }), SP_JSX.jsx(DFL.ToggleField, { label: "When the device powers off", description: "Not on a restart", checked: !!trm?.off_at_poweroff, onChange: tvOpt(c, "off_at_poweroff") })] }), more && SP_JSX.jsxs(Sec, { title: "Keep the TV from reacting", children: [SP_JSX.jsx(DFL.ToggleField, { label: "Don't turn the TV on when the device wakes", checked: !!trm?.no_wake_tv, onChange: tvOpt(c, "no_wake_tv") }), SP_JSX.jsx(DFL.ToggleField, { label: "Don't let the TV put the device to sleep", checked: !!trm?.no_tv_sleep, onChange: tvOpt(c, "no_tv_sleep") }), SP_JSX.jsx(DFL.ToggleField, { label: "Keep the TV off during Steam Link and Moonlight", checked: !!trm?.stream_no_wake, onChange: tvOpt(c, "stream_no_wake") })] })] }));
    },
    lab: (c, open) => {
        const { lab, ad, su } = c, nvidia = !!su?.installed_version && su.installed_vendor !== "amd", n = lab?.labs.filter((x) => x.on).length ?? 0;
        return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx("div", { style: SMALL, children: "Experiments. All off until you turn them on." }), nvidia && !lab && SP_JSX.jsx("div", { style: SMALL, children: "Loading\u2026" }), nvidia && lab && SP_JSX.jsxs(Sec, { title: "NVIDIA", children: [SP_JSX.jsx(DFL.ToggleField, { label: "Advanced Tinkering", description: "Allows the experiments below. Off removes every one of them", checked: lab.master, onChange: (v) => c.run(async () => { const r = await setNvLab("master", v); c.setLab(await getNvLab()); return r; }) }), lab.master && SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(Go, { label: "Game experiments", desc: "For all games or for one game", note: n ? `${n} on` : "None on", onClick: () => open("experiments") }), !c.xg && SP_JSX.jsx(Go, { label: "Undervolt", desc: "The same speed with less power and heat", onClick: () => open("undervolt") }), SP_JSX.jsx(Go, { label: "Performance Lab", desc: "Records 60 seconds of a game so you can compare changes", note: lab.perf?.runs?.length ? `${lab.perf.runs.length}` : undefined, onClick: () => open("perf") }), c.tr?.current !== "gtx10" && SP_JSX.jsx(Go, { label: "Driver Lab", desc: "Checks whether EGPU Buddy's patches work with newer drivers", onClick: () => open("driver") })] })] }), nvidia && c.vram?.available && SP_JSX.jsx(DFL.PanelSection, { title: "Driver test", children: c.vramRows() }), !c.nvb && SP_JSX.jsx(Sec, { title: "Connection", children: SP_JSX.jsx(DFL.ToggleField, { label: "USB4 link speed", description: "Shows the speed on Overview and warns about a slow cable or port", checked: !!ad?.usb4, onChange: (v) => c.run(() => setAddon("usb4", v)) }) })] }));
    },
    help: (c) => (SP_JSX.jsxs(SP_JSX.Fragment, { children: [SP_JSX.jsx(DFL.PanelSection, { title: "Support report", children: c.reportRows() }), c.mm?.available && SP_JSX.jsx(DFL.PanelSection, { title: "Find the cause", children: c.modRows() }), SP_JSX.jsx(Sec, { title: "About", children: SP_JSX.jsx(Act, { label: `${appName()} ${PLUGIN_VERSION}`, desc: "Free and open source", children: SP_JSX.jsx(Btn, { onClick: () => DFL.showModal(SP_JSX.jsx(NotesModal, {})), children: "Release notes" }) }) })] })),
    shaders: (c) => c.shaderRows(), presets: (c) => c.presetRows() ?? "Loading…", experiments: (c) => c.labRows() ?? "Loading…",
    undervolt: (c) => c.undervoltRows(), perf: (c) => c.perfRows() ?? "Loading…", driver: (c) => c.driverLabRows() ?? "Reading NVIDIA's release list…",
};
// no "separator" and visible: true on every page: Steam leaves out a separator before pages without it, and then the
// highlight lands one tab below the page that is shown
const MENU = [["overview", "Overview", FaHome], ["screens", "Screens & TV", FaDesktop], ["graphics", "Graphics", FaGamepad], ["handheld", "Handheld", FaHandPointer], ["settings", "Settings", FaCog]];
const PAGES = { ...PARTS, graphics: (c, open) => SP_JSX.jsxs(SP_JSX.Fragment, { children: [PARTS.graphics(c, open), PARTS.power(c, open), PARTS.games(c, open)] }) };
const pageTitle = (id, c) => id === "graphics" && c?.su ? (c.su.installed_vendor === "amd" ? "Adrenaline settings" : "NVIDIA settings") : MORE_TITLE[id] ?? MENU.find(([x]) => x === id)[1];
// built from its own live state: only the open page exists, so only what it shows is read
function PageBody({ id, open, full }) {
    useLook(); // the "New look" switch redraws
    const c = useBuddy({ need: PAGE_NEEDS[id], full });
    const notices = id === "overview" || id === "settings";
    return (SP_JSX.jsxs(SP_JSX.Fragment, { children: [notices && c.noticeRows(id === "settings"), id in MORES ? MORES[id](c, open) : PAGES[id](c, open), notices ? c.resultRows() : c.msg && SP_JSX.jsx("div", { style: { ...SMALL, margin: "10px 0" }, children: c.msg })] }));
}
const DOT = SP_JSX.jsx("span", { style: { position: "absolute", top: "-3px", right: "-6px", width: "8px", height: "8px", borderRadius: "50%", background: "#ffa500" } }); // an update is waiting
function FullPage() {
    const [nvb, setNvb] = SP_REACT.useState(APP_NAME.v === "NV GPU Buddy"), [amd, setAmd] = SP_REACT.useState(null), [upd, setUpd] = SP_REACT.useState(false);
    SP_REACT.useEffect(() => { getSetup().then((x) => { setNvb(x.track === "nv-gpu-buddy"); if (x.installed_version)
        setAmd(x.installed_vendor === "amd"); }).catch(() => { }); getUpdate().then((u) => setUpd(!!u.available && vt(u.available) > vt(PLUGIN_VERSION))).catch(() => { }); }, []);
    const pages = MENU.map(([id, title, Icon]) => ({ visible: true, title: id === "graphics" && amd !== null ? (amd ? "Adrenaline" : "NVIDIA") : id === "handheld" && nvb ? "Device" : title,
        icon: id === "settings" && upd ? SP_JSX.jsxs("span", { style: { position: "relative" }, children: [SP_JSX.jsx(Icon, {}), DOT] }) : SP_JSX.jsx(Icon, {}), route: `${PAGE}/${id}`, content: SP_JSX.jsx(PageBody, { id: id, open: openFull, full: true }, id) }));
    return SP_JSX.jsx(DFL.SidebarNavigation, { title: appName(), showTitle: true, pages: pages });
}
const MorePage = ({ id }) => (SP_JSX.jsxs("div", { style: { marginTop: "40px", height: "calc(100% - 80px)", overflowY: "auto", padding: "16px 24px", boxSizing: "border-box" }, children: [SP_JSX.jsx("div", { className: DFL.staticClasses.Title, style: { marginBottom: "12px" }, children: MORE_TITLE[id] }), SP_JSX.jsx(DFL.Focusable, { children: SP_JSX.jsx(PageBody, { id: id, open: openFull, full: true }) })] }));
// Decky keeps these routes until they are removed; anything missing after a Steam or Decky update: pages open in the panel
const addPages = () => {
    try {
        if (!DFL.SidebarNavigation)
            return;
        routerHook.addRoute(PAGE, () => SP_JSX.jsx(FullPage, {}));
        Object.keys(MORE_TITLE).forEach((id) => routerHook.addRoute(`${MORE}/${id}`, () => SP_JSX.jsx(MorePage, { id: id })));
        fullPages = true;
    }
    catch {
        fullPages = false;
    }
};
const dropPages = () => { try {
    routerHook.removeRoute(PAGE);
    Object.keys(MORE_TITLE).forEach((id) => routerHook.removeRoute(`${MORE}/${id}`));
}
catch { /* never added */ } };
function Panel() {
    useLook();
    const [here, setHere] = SP_REACT.useState([]); // only without full pages: the page shown in the panel
    const c = useBuddy({ need: here.length ? [] : ["live", "awake", "card"], full: false }), { s, su, trm } = c, inst = !!su?.installed_version;
    // Steam opens the menu scrolled to the button used last, which hides the screens: always start at the top
    const top = SP_REACT.useRef(null), visible = useQuickAccessVisible();
    SP_REACT.useEffect(() => {
        if (!visible || !s || here.length)
            return;
        const up = () => { let e = top.current; while (e && !/auto|scroll/.test(getComputedStyle(e).overflowY))
            e = e.parentElement; if (e)
            e.scrollTop = 0; };
        const t = [0, 120, 350].map((ms) => setTimeout(up, ms));
        return () => t.forEach(clearTimeout);
    }, [visible, !!s]);
    const open = (id) => fullPages ? openFull(id) : setHere([...here, id]);
    if (here.length) {
        const id = here[here.length - 1];
        return (SP_JSX.jsxs(DFL.PanelSection, { title: pageTitle(id, c), children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.ButtonItem, { layout: "below", onClick: () => setHere(here.slice(0, -1)), children: "Back" }) }), SP_JSX.jsx(PageBody, { id: id, open: open, full: false }, id)] }));
    }
    if (!s)
        return SP_JSX.jsx(DFL.PanelSection, { children: SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(Head, { c: c }) }) }); // all at once: blocks that arrive later push the panel down, past the screens
    const upd = !!(c.up?.available && vt(c.up.available) > vt(PLUGIN_VERSION));
    const links = [["graphics", su?.installed_vendor === "amd" ? "Adrenaline" : inst ? "NVIDIA" : "Graphics", FaGamepad], ["screens", "Screens & TV", FaDesktop], ["handheld", c.nvb ? "Device" : "Handheld", FaHandPointer], ["settings", "Settings", FaCog]];
    // overflowAnchor: a block that arrives later must not push the top (the screens) out of view
    return (SP_JSX.jsxs("div", { ref: top, style: { overflowAnchor: "none" }, children: [SP_JSX.jsxs(DFL.PanelSection, { children: [SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(Head, { c: c }) }), c.noticeRows(), s && !s.game_mode && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsxs("div", { style: { fontSize: "12px", opacity: 0.8 }, children: ["In Desktop mode use the ", appName(), " desktop app."] }) }), !c.nvb && c.gameUp && s?.game_mode && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px", color: "#f0b429" }, children: "Exit the game to switch screens, attach or detach." }) }), !c.nvb && s?.attach_pending && SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx("div", { style: { fontSize: "12px" }, children: "eGPU plugged in. Close the game, then press Attach." }) })] }), !c.nvb && SP_JSX.jsxs(DFL.PanelSection, { title: "Play on", children: [SP_JSX.jsx(Tiles, { c: c, small: true }), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(AttachOrDetach, { c: c }) }), c.gmRow()] }), c.resultRows(), (c.live?.available || c.awake || !!trm?.routes.length) && SP_JSX.jsxs(DFL.PanelSection, { title: "Quick settings", children: [SP_JSX.jsx(LiveRows, { c: c, short: true }), SP_JSX.jsx(AwakeRow, { c: c, short: true }), !!trm?.routes.length && SP_JSX.jsxs(DFL.PanelSectionRow, { children: [SP_JSX.jsx("div", { style: { fontSize: "13px", margin: "6px 0" }, children: "TV volume" }), SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px" }, children: [["−", "down"], ["+", "up"], ["Mute", "mute"]].map(([l, k]) => SP_JSX.jsx(DFL.DialogButton, { style: { flex: 1, minWidth: 0, padding: "8px 4px" }, onClick: () => c.run(() => tvKey(k)), children: l }, k)) })] })] }), SP_JSX.jsxs(DFL.PanelSection, { title: "More settings", children: [[0, 2].map((i) => SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(DFL.Focusable, { "flow-children": "row", style: { display: "flex", gap: "8px", margin: "4px 0" }, children: links.slice(i, i + 2).map(([id, label, Icon]) => SP_JSX.jsxs(DFL.DialogButton, { style: { flex: 1, minWidth: 0, padding: "10px 8px", fontSize: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", whiteSpace: "nowrap" }, onClick: () => open(id), children: [SP_JSX.jsx(Icon, { style: { flex: "0 0 auto" } }), label, id === "settings" && upd && SP_JSX.jsx("span", { style: { width: "8px", height: "8px", borderRadius: "50%", background: "#ffa500" } })] }, id)) }) }, i)), SP_JSX.jsx(DFL.PanelSectionRow, { children: SP_JSX.jsx(LookSwitch, {}) })] })] }));
}
const useLook = () => { const [, tick] = SP_REACT.useState(0); SP_REACT.useEffect(() => { const f = () => tick((n) => n + 1); look.subs.add(f); return () => { look.subs.delete(f); }; }, []); return look.v; };
function Content() { const v = useLook(); return v === "new" ? SP_JSX.jsx(Panel, {}) : v === "classic" ? SP_JSX.jsx(Classic, {}) : null; }
// after the update that brings the new look: asked once, on an existing install, with no game or install running
let lookAsked = false;
const maybeOfferLook = async () => {
    if (lookAsked || suiOpen || trialOpen || DFL.Router.MainRunningApp || !(await getUiStyle()).ask)
        return;
    lookAsked = suiOpen = true;
    const done = (v) => async () => { suiOpen = false; const r = await setLook(v); if (r.ok && v === "new" && fullPages)
        openFull("overview"); };
    DFL.showModal(SP_JSX.jsx(DFL.ConfirmModal, { strTitle: `Try the new ${appName()} look?`, strDescription: "The basics stay in the side panel. Everything else moves to full pages with a menu, so there is much less scrolling. Your settings stay as they are, and you can switch back any time with the New look switch at the bottom of the side panel.", strOKButtonText: "Try the new look", strCancelButtonText: "Keep the current look", onOK: done("new"), onCancel: done("classic") }));
};
// the panel's title: "NV GPU Buddy" in that mode (read once when Decky loads the plugin)
function Title() {
    const [n, setN] = SP_REACT.useState(appName());
    SP_REACT.useEffect(() => { getSetup().then((x) => { if (x?.track === "nv-gpu-buddy") {
        APP_NAME.v = "NV GPU Buddy";
        setN(APP_NAME.v);
    } }).catch(() => { }); }, []);
    return SP_JSX.jsx("div", { className: DFL.staticClasses.Title, children: n });
}
var index = definePlugin(() => {
    ui("plugin frontend loaded");
    getGpuKeep().then(tabPrefs).catch(() => { });
    addPages();
    getUiStyle().then((x) => showLook(x.style)).catch(() => showLook("classic"));
    // Keep awake: Steam's own sleep timers stay at Never while it is on and an eGPU is mounted. No eGPU: paused (timers put
    // back, sleep block dropped) but the user's choice stays on, and it resumes when the eGPU is back (also after a reboot).
    // ponytail: 3 minutes of no eGPU before pausing — the Thunderbolt link can take minutes to come up after boot/replug
    let neverSet = false, goneSince = 0, restored = false;
    const awakeCheck = async () => {
        const a = await getKeepAwake();
        if (!a.enabled) {
            neverSet = false;
            goneSince = 0;
            restored = false;
            return;
        }
        if (a.egpu) {
            goneSince = 0;
            restored = false;
            if (!a.active)
                await setKeepAwake(true);
            if (!neverSet) {
                await steamSleep(0, 0);
                neverSet = true;
            }
            return;
        }
        goneSince = goneSince || Date.now();
        if (!restored && Date.now() - goneSince > 180000) {
            await pauseKeepAwake();
            await steamSleep(a.prev[0], a.prev[1]);
            neverSet = false;
            restored = true;
        }
    };
    awakeCheck().catch(() => { });
    // the finish line must reach the user even when the menu was closed or Decky restarted (plugin update) meanwhile
    const notices = setInterval(async () => {
        try {
            const t = await popNotice();
            if (t)
                toaster.toast({ title: appName(), body: t, duration: 15000 });
        }
        catch { /* backend not up yet */ }
        try {
            await maybeShowTrial();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeOfferScreen();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeOfferSteamUi();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeAskKernel();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeOfferLook();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeOfferClawdeck();
        }
        catch { /* backend not up yet */ }
        try {
            await maybeOfferAtlas8Fix();
        }
        catch { /* backend not up yet */ }
        try {
            await awakeCheck();
        }
        catch { /* backend not up yet */ }
        try {
            if (tabPref.on && tabPref.egpuOnly)
                await tabSync();
        }
        catch { /* backend not up yet */ }
        try {
            const ch = await gameResSync();
            for (const [id, res] of Object.entries(ch))
                window.SteamClient?.Apps?.SetAppResolutionOverride(Number(id), res);
        }
        catch { /* backend not up yet */ }
    }, 5000);
    // a game starting: match its Steam game resolution to the screen Game Mode is on (Setup option, on by default)
    const sc = window.SteamClient, details = () => window.appDetailsStore;
    // a screen or mode change (another screen, XR glasses switched to ultrawide): its best mode, after Steam settles
    let modeTimer = null;
    const modes = sc?.System?.DisplayManager?.RegisterForStateChanges?.(() => { clearTimeout(modeTimer); modeTimer = setTimeout(() => applyBestScreenModes().catch(() => { }), 2000); });
    setTimeout(() => applyBestScreenModes().catch(() => { }), 3000);
    const launches = sc?.Apps?.RegisterForGameActionStart?.(async (_id, appid, action) => {
        if (!/launch/i.test(String(action)))
            return;
        try {
            const id = Number(appid), r = await gameResFor(id, details()?.GetAppDetails(id)?.strResolutionOverride ?? "");
            if (r.set)
                sc.Apps.SetAppResolutionOverride(id, r.set);
        }
        catch { /* backend not up yet */ }
    });
    return {
        name: "EGPU Buddy",
        title: SP_JSX.jsx(Title, {}),
        content: SP_JSX.jsx(Content, {}),
        icon: SP_JSX.jsx(FaPlug, {}),
        onDismount() { dropPages(); if (tabPref.shown || tabPref.on)
            qamTab(false); clearInterval(notices); launches?.unregister?.(); modes?.unregister?.(); clearTimeout(modeTimer); },
    };
});

export { index as default };
//# sourceMappingURL=index.js.map
