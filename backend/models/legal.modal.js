import mongoose from "mongoose";

const legalDocumentsSchema = new mongoose.Schema({
	privacyPolicyMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
	privacyPolicySections:[
        {
            title: {type: String, default: ''},
			icon:{type:String,default:''},
            content: {type: String, default: ''},
            visible:{type:Boolean,default:true},
			lastUpdated:{type:Date,default:new Date()},
			subsections:[{
				title: {type: String, default: ''},
				content: {type: String, default: ''},
				visible:{type:Boolean,default:true}
			}]
        }
    ],
	termsMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
	termsSections:[
        {
            title: {type: String, default: ''},
			icon:{type:String,default:''},
            content: {type: String, default: ''},
			visible:{type:Boolean,default:true},
			lastUpdated:{type:Date,default:new Date()},
			subsections:[{
				title: {type: String, default: ''},
				content: {type: String, default: ''},
				visible:{type:Boolean,default:true}
			}]
        }
    ],
	faqsMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
    faqs: [
        {
            question: {type: String, default: ''},
            answer: {type: String, default: ''},
            category: {type: String, default: ''},
			visible:{type:Boolean,default:true}
        }
    ],
	aboutMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
	aboutSections:[
		{
			title: {type: String, default: ''},
			content: {type: String, default: ''},
			visible:{type:Boolean,default:true},
			
		}
	],
    contactMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
	contactInfo:[{
		type:{type:String,default:''},
		label:{type:String,default:''},
		value:{type:String,default:''},
		icon:{type:String,default:''},
		visible:{type:String,default:''},
	}],
	contactFormMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
	},
	contactFormFields:[{
		name:{type:String, default:''},
		label:{type:String, default:''},
		type:{type:String, default:''},
		placeholder:{type:String, default:''},
		required:{type:Boolean, default:true},
		visible:{type:Boolean, default:true},
		options:[{type:String, default:[]}],
		order:{type:Number, default:1},
		validation:{
			minLength:{type:Number, default:0},
			maxLength:{type:Number, default:0},
		}
	}],
	teamMembers:[{
		name:{type:String, default:''},
		role:{type:String, default:''},
		bio:{type:String, default:''},
		image:{type:String, default:''},
		email:{type:String, default:''},
		linkedin:{type:String, default:''},
		visible:{type:Boolean,default:true}
	}],
    
    
},{timestamps:true});

const LegalSettings = mongoose.model('LegalSettings', legalDocumentsSchema);

export default LegalSettings;