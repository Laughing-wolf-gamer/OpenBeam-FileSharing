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
			backgroundImage:{type:String, default: ''},
			visible:{type:Boolean,default:true},
		}
	],
	teamMembers:[{
		name:{type:String, default:''},
		role:{type:String, default:''},
		bio:{type:String, default:''},
		image:{type:String, default:''},
		email:{type:String, default:''},
		linkedin:{type:String, default:''},
		visible:{type:Boolean,default:true}
	}],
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
	
	cookiePolicy:{
		version:{type:String,default:''},
		effectiveDate:{type:Date,default:new Date()},
		lastUpdated:{type:Date,default:new Date()},
		generalInfo:{
			whatAreCookies:{type:String,default:''},
			whyWeUseCookies:{type:String,default:''},
			howToControlCookies:{type:String,default:''},
			cookieConsent:{type:String,default:''}
		},
		categories:[{
			name:{type:String,default:''},
			icon:{type:String,default:''},
			description:{type:String,default:''},
			enabled:{type:Boolean,default:true},
			required:{type:Boolean,default:true},
			lastUpdated:{type:Date,default:new Date()},
			cookies:[{
				name:{type:String,default:''},
				purpose:{type:String,default:''},
				duration:{type:String,default:''},
				type:{type:String,default:''},
				domain:{type:String,default:''},
				dataCollected:[{type:String,default:''}]
			}]
		}]
	},
	seo:{
		UploadPageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		SharePageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		FolderUploadPageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		RealTimeSharePageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		BlogPageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		CookieSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		},
		AboutPageSeo:{
			title: {type: String, default: ''},
			description: {type: String, default: ''},
			keywords: {type: String, default: ''},
			cannonical: {type: String, default: ''},
		}
	},
},{timestamps:true});

for (const key of ['UploadPageSeo', 'SharePageSeo', 'FolderUploadPageSeo', 'RealTimeSharePageSeo', 'BlogPageSeo', 'CookieSeo', 'AboutPageSeo']) {
    legalDocumentsSchema.add({ [`seo.${key}.robots`]: { type: String, default: 'index, follow' }, [`seo.${key}.image`]: String });
}

const LegalSettings = mongoose.model('LegalSettings', legalDocumentsSchema);

export default LegalSettings;