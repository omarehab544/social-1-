"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FollowStatusEnum = exports.ProviderEnum = exports.RoleEnum = exports.GenderEnum = void 0;
var GenderEnum;
(function (GenderEnum) {
    GenderEnum["male"] = "male";
    GenderEnum["female"] = "female";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var RoleEnum;
(function (RoleEnum) {
    RoleEnum["user"] = "user";
    RoleEnum["admin"] = "admin";
})(RoleEnum || (exports.RoleEnum = RoleEnum = {}));
var ProviderEnum;
(function (ProviderEnum) {
    ProviderEnum["system"] = "system";
    ProviderEnum["google"] = "google";
})(ProviderEnum || (exports.ProviderEnum = ProviderEnum = {}));
var FollowStatusEnum;
(function (FollowStatusEnum) {
    FollowStatusEnum["pending"] = "pending";
    FollowStatusEnum["accepted"] = "accepted";
})(FollowStatusEnum || (exports.FollowStatusEnum = FollowStatusEnum = {}));
