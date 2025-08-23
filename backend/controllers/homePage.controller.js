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
			DemoVideos: demoVideos,
        });
        await homePageData.save();
        return res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData});
    }
    if(HeroContent !== undefined) homePageData.HeroContent = HeroContent
    if(Testimonials !== undefined) homePageData.Testimonials = Testimonials
    if(whyChooseUs !== undefined) homePageData.whyChooseUs = whyChooseUs;
    if(statistics !== undefined) homePageData.statistics = statistics
    if(howItWorks !== undefined) homePageData.howItWorks = howItWorks
    if(demoVideos !== undefined) homePageData.DemoVideos = demoVideos
    const updateHome = await homePageData.save();
    res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData:updateHome});
}
export const getHomePageContent = async (req, res) => {
    const homePageData = await HomePageContent.findOne();
    res.status(200).json({success: true,message:"Get Home Page Data!", homePageData});
}