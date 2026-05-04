"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReTI_os = exports.osRegisterCode = void 0;
var osRegisterCode;
(function (osRegisterCode) {
    osRegisterCode[osRegisterCode["PC"] = 0] = "PC";
    osRegisterCode[osRegisterCode["IN1"] = 1] = "IN1";
    osRegisterCode[osRegisterCode["IN2"] = 2] = "IN2";
    osRegisterCode[osRegisterCode["ACC"] = 3] = "ACC";
    osRegisterCode[osRegisterCode["SP"] = 4] = "SP";
    osRegisterCode[osRegisterCode["BAF"] = 5] = "BAF";
    osRegisterCode[osRegisterCode["CS"] = 6] = "CS";
    osRegisterCode[osRegisterCode["DS"] = 7] = "DS";
    osRegisterCode[osRegisterCode["I"] = 8] = "I";
})(osRegisterCode || (exports.osRegisterCode = osRegisterCode = {}));
const SRAM_SIZE = (1 << 12);
const EPROM_SIZE = (1 << 8);
class ReTI_os {
    register_names = ["PC", "IN1", "IN2", "ACC", "SP", "BAF", "CS", "DS", "I"];
    step(_cpu, _instruction) {
        return 0;
    }
    emulate(_cpu, _token) {
        return 0;
    }
}
exports.ReTI_os = ReTI_os;
//# sourceMappingURL=architecture_os.js.map