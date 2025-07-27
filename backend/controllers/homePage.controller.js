import HomePageContent from "../models/homePage.model.js";


export const updateHomePageContent = async (req, res) => {
	const heroImage = req.image;
    const{
        HeroContent,
        Testimonials,
        whyChooseUs,
        statistics,
        howItWorks
    } = req.body;
	const parsedHeroContent = JSON.parse(HeroContent);
	const parsedTestimonial = JSON.parse(Testimonials);
	const parsedWhyChooseUs = JSON.parse(whyChooseUs);
	const parsedStatistics = JSON.parse(statistics);
	const parsedHowItWorks = JSON.parse(howItWorks);
    let homePageData = await HomePageContent.findOne({});
    if(!homePageData){
        homePageData = new HomePageContent({
            HeroContent:{...parsedHeroContent,backgroundImage:heroImage ?? ''},
            Testimonials:parsedTestimonial,
            whyChooseUs:parsedWhyChooseUs,
            statistics:parsedStatistics,
            howItWorks:parsedHowItWorks
        });
        await homePageData.save();
        return res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData});
    }
    if(parsedHeroContent !== undefined) homePageData.HeroContent = {...parsedHeroContent,backgroundImage:heroImage ?? homePageData.HeroContent.backgroundImage};
    if(parsedTestimonial!== undefined) homePageData.Testimonials = parsedTestimonial
    if(parsedWhyChooseUs!== undefined) homePageData.whyChooseUs = parsedWhyChooseUs;
    if(parsedStatistics!== undefined) homePageData.statistics = parsedStatistics
    if(parsedHowItWorks !== undefined) homePageData.howItWorks = parsedHowItWorks
    await homePageData.save();
    res.status(200).json({success:true,message: "Home Page Content Updated Successfully",homePageData});
}


export const getHomePageContent = async (req, res) => {
    const homePageData = await HomePageContent.findOne();
    res.status(200).json({success: true,message:"Get Home Page Data!", homePageData});
}