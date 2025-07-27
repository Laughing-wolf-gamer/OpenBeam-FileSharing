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
				icon: {type: String, default: ''},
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
				icon: {type: String, default: ''},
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
	faqCategories:[{
		name:{type:String,default:''},
		icon:{type:String,default:''},
		color:{type:String,default:''},
	}],
    faqs: [
        {
            question: {type: String, default: ''},
            answer: {type: String, default: ''},
            category: {type: String, default: ''},
            helpfull: {type: Number, default: 0},
            notHelpful: {type: Number, default: 0},
			tags:[
				{type: String, default: ''}
			],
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
	contactFormMeta:{
		title: {type: String, default: ''},
		description: {type: String, default: ''},
		keywords: {type: String, default: ''},
		lastUpdated: {type: Date, default: new Date()},
		contactInfo:[{
			type: {type: String, default: ''},
			label: {type: String, default: ''},
			value: {type: String, default: ''},
			icon: {type: String, default: ''},
			link: {type: String, default: ''},
			description: {type: String, default: ''},
			visible:{type:Boolean,default:true}
		}]
	},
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