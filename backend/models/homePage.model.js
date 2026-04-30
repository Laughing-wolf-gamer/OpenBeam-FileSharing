import mongoose from "mongoose";

const HomePageContentSchema = new mongoose.Schema({
    HeroContent:{
        title:{type:String, default:''},
        subtitle:{type:String, default:''},
        description:{type:String, default:''},
        ctaText:{type:String, default:''},
        ctaLink:{type:String, default:''},
        backgroundImage:{type:String, default:''},
		backgroundImageAlt:{type:String, default:''},
		
    },
	DemoVideos:{
		title:{type:String, default:''},
		description:{type:String, default:''},
		demoVideos:[{
			title:{type:String, default:''},
			description:{type:String, default:''},
			videoUrl:{type:String, default:''},
			thumbnailUrl:{type:String, default:''},
			cta:{
				text:{type:String, default:''},
				link:{type:String, default:''}
			}
		}],
		enable:{type:Boolean, default:true}
	},
    Testimonials:[{
        name:{type:String, default:''},
        role:{type:String, default:''},
        company:{type:String, default:''},
        content:{type:String, default:''},
        rating:{type:Number, default:3},
        avatar:{type:String, default:''},
		enable:{type:Boolean, default:true}
    }],
    whyChooseUs:[{
        title:{type:String, default:''},
		videoUrlTemplate:{type:String, default:''}, // New field for video URL template
		videoUrl:{type:String, default:''}, // New field for specific video URL
        description:{type:String, default:''},
        icon:{type:String, default:''},
		enable:{type:Boolean, default:true}
    }],
    howItWorks:[{
        title:{type:String, default:''},
        description:{type:String, default:''},
        icon:{type:String, default:''},
		enable:{type:Boolean, default:true}
    }],
    statistics:[{
        label:{type:String, default:''},
        value:{type:String, default:'5.5M+'},
        description:{type:String, default:'5.5M+'},
        icon:{type:String, default:''},
		enable:{type:Boolean, default:true}
    }]
},{timestamps: true });


const HomePageContent = mongoose.model('HomePageContent', HomePageContentSchema);

export default HomePageContent;