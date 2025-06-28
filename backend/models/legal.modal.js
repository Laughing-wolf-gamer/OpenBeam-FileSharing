import mongoose from "mongoose";

const legalDocumentsSchema = new mongoose.Schema({
    contactUsInfo:[
        {
            type:{type: String, default: ''},
            label:{type: String, default: ''},
            value:{type: String, default: ''},
            icon: {type: String, default: ''},
        }
    ],
    faqs: [
        {
            question: {type: String, default: ''},
            answer: {type: String, default: ''},
            category: {type: String, default: ''}
        }
    ],
    termsConditions:[
        {
            title: {type: String, default: ''},
            content: {type: String, default: ''},
            lastUpdated: {type: Date, default: new Date()},
        }
    ],
    privacyPolicy:[
        {
            title: {type: String, default: ''},
            content: {type: String, default: ''},
            lastUpdated: {type: Date, default: new Date()},
        }
    ]
},{timestamps:true});

const LegalSettings = mongoose.model('LegalSettings', legalDocumentsSchema);

export default LegalSettings;