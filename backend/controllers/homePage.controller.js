import redis from "../lib/connectRed.js";
import logger from "../lib/winston.utils.js";
import HomePageContent from "../models/homePage.model.js";


export const updateHomePageContent = async (req, res) => {
    const{
        HeroContent,
        Testimonials,
        whyChooseUs,
        statistics,
        howItWorks,
		demoVideos,
    } = req.body;
    let homePageData = await HomePageContent.findOne({});
    if(!homePageData){
        homePageData = new HomePageContent({
            HeroContent,
            Testimonials,
            whyChooseUs,
            statistics,
            howItWorks,
			DemoVideos: demoVideos ? {
				...demoVideos,
				demoVideos: demoVideos.demoVideos ? demoVideos.demoVideos.map(d => ({
					title: d.title || '',
					description: d.description || '',
					videoUrl: d.videoUrl || '',
					thumbnailUrl: d.thumbnailUrl || '',
					cta: { text: d.cta?.text || '', link: d.cta?.link || '' }
				})) : []

			} : undefined,
        });
        await homePageData.save();
        await redis.set('homePageContent', JSON.stringify(homePageData),"EX", 60); // Cache for 1 minute
        return res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData});
    }
    if(HeroContent !== undefined) homePageData.HeroContent = HeroContent
    if(Testimonials !== undefined) homePageData.Testimonials = Testimonials
    if(whyChooseUs !== undefined) homePageData.whyChooseUs = whyChooseUs;
    if(statistics !== undefined) homePageData.statistics = statistics
    if(howItWorks !== undefined) homePageData.howItWorks = howItWorks
    if(demoVideos !== undefined) homePageData.DemoVideos = {
		...demoVideos,
		demoVideos: demoVideos.demoVideos ? demoVideos.demoVideos.map(d => ({
			title: d.title || '',
			description: d.description || '',
			videoUrl: d.videoUrl || '',
			thumbnailUrl: d.thumbnailUrl || '',
			cta: { text: d.cta?.text || '', link: d.cta?.link || '' }
		})) : []

	}
    const updateHome = await homePageData.save();
    await redis.set('homePageContent', JSON.stringify(updateHome),"EX", 60); // Cache for 1 minute
    res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData:updateHome});
}
export const getHomePageContent = async (req, res) => {
    const cached = req.query.renderer === '1' ? null : await redis.get('homePageContent');
	if(cached){
		return res.status(200).json({success: true, homePageData: JSON.parse(cached)});
	}
	let homePageData = await HomePageContent.findOne({});
	if(!homePageData){
		homePageData = new HomePageContent({});
		await homePageData.save();
	}
    await redis.set('homePageContent', JSON.stringify(homePageData),"EX", 60); // Cache for 1 hour
    res.status(200).json({success: true, homePageData});
}