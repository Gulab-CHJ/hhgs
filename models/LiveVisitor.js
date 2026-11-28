
const mongoose = require("mongoose");

const liveVisitorSchema = new mongoose.Schema({
    visitorHash: {
        type: String,
        required: true,
        unique: true,
        index: true
    },

    lastSeen: {
        type: Date,
        required: true,
        default: Date.now,
        index: true
    },

    path: {
        type: String,
        default: "/"
    },

    device: {
        type: String,
        enum: ["Mobile", "Desktop", "Tablet"],
        default: "Desktop"
    }
});

// पुराने inactive visitor records को 30 दिन बाद साफ करेगा
liveVisitorSchema.index(
    { lastSeen: 1 },
    { expireAfterSeconds: 60 * 60 * 24 * 30 }
);

module.exports = mongoose.model(
    "LiveVisitor",
    liveVisitorSchema
);
