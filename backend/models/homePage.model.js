import mongoose from "mongoose";

const HomePageContentSchema = new mongoose.Schema({
    HeroContent:{
        title:{type:String, default:''},
        subtitle:{type:String, default:''},
        description:{type:String, default:''},
        ctaText:{type:String, default:''},
        ctaLink:{type:String, default:''},
        backgroundImage:{type:String, default:''}
    },
    Testimonials:[{
        name:{type:String, default:''},
        role:{type:String, default:''},
        company:{type:String, default:''},
        content:{type:String, default:''},
        rating:{type:Number, default:3},
        avatar:{type:String, default:''}
    }],
    whyChooseUs:[{
        title:{type:String, default:''},
        description:{type:String, default:''},
        icon:{type:String, default:''},
        order:{type:Number, default:1}
    }],
    howItWorks:[{
        title:{type:String, default:''},
        description:{type:String, default:''},
        icon:{type:String, default:''},
        order:{type:Number, default:1}
    }],
    statistics:[{
        label:{type:String, default:''},
        value:{type:String, default:'5.5M+'},
        description:{type:String, default:'5.5M+'},
        order:{type:Number, default:1},
        icon:{type:String, default:''},
    }]
},{timestamps: true });


const HomePageContent = mongoose.model('HomePageContent', HomePageContentSchema);

export default HomePageContent;