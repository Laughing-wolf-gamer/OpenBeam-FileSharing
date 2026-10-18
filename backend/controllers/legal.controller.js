import redis from "../lib/connectRed.js";
import LegalSettings from "../models/legal.modal.js";



export const updateLegalSettings = async (req, res) => {
    const{
        privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		faqsMeta,
        faqs,
		faqCategories,
		aboutMeta,
		aboutSections,
		contactFormMeta,
		cookiePolicy,
		seoSettings,
    } = req.body;
    let legalSettings = await LegalSettings.findOne();
    if(!legalSettings){
		legalSettings = new LegalSettings({
			privacyPolicyMeta,
			privacyPolicySections,
			termsMeta,
			termsSections,
			faqsMeta,
			faqs,
			faqCategories,
			aboutMeta,
			aboutSections,
			contactFormMeta,
			cookiePolicy,
			seo:seoSettings
		});
        await legalSettings.save();
        return res.status(201).json({
            success: true,
            message: "Legal settings created successfully",
            legalSettings,
        });
    }
	
    if(privacyPolicyMeta !== undefined) legalSettings.privacyPolicyMeta = privacyPolicyMeta;
    if(privacyPolicySections !== undefined) legalSettings.privacyPolicySections = privacyPolicySections;
    if(termsMeta !== undefined) legalSettings.termsMeta = termsMeta;
    if(termsSections !== undefined) legalSettings.termsSections = termsSections;
    if(faqsMeta !== undefined) legalSettings.faqsMeta = faqsMeta;
    if(faqs !== undefined) legalSettings.faqs = faqs;
    if(faqCategories !== undefined) legalSettings.faqCategories = faqCategories;
    if(aboutMeta !== undefined) legalSettings.aboutMeta = aboutMeta;
    if(aboutSections !== undefined) legalSettings.aboutSections = aboutSections;
    if(contactFormMeta !== undefined) legalSettings.contactFormMeta = contactFormMeta;
	if(cookiePolicy !== undefined) legalSettings.cookiePolicy = cookiePolicy;
	if(seoSettings !== undefined) legalSettings.seo = seoSettings;

    const UpdatedLegal = await legalSettings.save();
	await redis.set('legalSettings', JSON.stringify(UpdatedLegal), 'EX', 60 * 60); // Cache for 1 hour
    res.status(200).json({
        success: true,
        message: "Legal settings updated successfully",
        legalSettings:UpdatedLegal,
    });
}
export const removeTeamMember = async(req,res)=>{
	const {id} = req.params;
	const legalSettings = await LegalSettings.findOne({});
	const teamMembers = legalSettings.teamMembers;
	const teamMember = teamMembers.findIndex((member) => member._id.toString() === id);
	if(teamMember === -1){
		return res.status(404).json({
			success: false,
			message: "Team member not found",
		});
	}
	teamMembers.splice(teamMember, 1);
	legalSettings.teamMembers = teamMembers;
	const updatedLegalSettings = await legalSettings.save();
	await redis.set('legalSettings', JSON.stringify(updatedLegalSettings), 'EX', 60 * 60); // Cache for 1 hour
	res.status(200).json({
		success: true,
		message: "Team member removed successfully",
		legalSettings: updatedLegalSettings,
	});
}
export const toggleVisibleTeamMember = async(req,res)=>{
	const {id} = req.params;
	const legalSettings = await LegalSettings.findOne({});
	const teamMembers = legalSettings.teamMembers;
	const teamMember = teamMembers.findIndex((member) => member._id.toString() === id);
	if(teamMember === -1){
		return res.status(404).json({
			success: false,
			message: "Team member not found",
		});
	}
	teamMembers[teamMember].visible = !teamMembers[teamMember].visible;
	legalSettings.teamMembers = teamMembers;
	const updatedLegalSettings = await legalSettings.save();
	await redis.set('legalSettings', JSON.stringify(updatedLegalSettings), 'EX', 60 * 60); // Cache for 1 hour
	res.status(200).json({
		success: true,
		message: "Team member visibility toggled successfully",
		legalSettings: updatedLegalSettings,
	});
}
export const updateAboutUsTeamMembers = async(req,res)=>{
	const {
		name,
		role,
		bio,
		email,
		linkedin,
		visible,
		image,
		index,
	} = req.body;
	const legalSettings = await LegalSettings.findOne({});
	const teamMembers = legalSettings.teamMembers;
	const teamMember = teamMembers.findIndex((_,i) => i === Number(index));
	if(teamMember === -1){
		if(image === null){
			return res.status(404).json({
				success: false,
				message: "Team member not found",
			});
		}
		const newMember = {
			name,
			role,
			bio,
			image,
			email,
			linkedin,
			visible,
		}
		teamMembers.push(newMember);
	}else{
		const member = teamMembers[teamMember];
		if(image === null){
			member.name = name;
			member.role = role;
			member.bio = bio;
			member.email = email;
			member.linkedin = linkedin;
			member.visible = visible;
		}else{
			member.name = name;
			member.role = role;
			member.bio = bio;
			member.image = image;
			member.email = email;
			member.linkedin = linkedin;
			member.visible = visible;
		}
	}
	legalSettings.teamMembers = teamMembers;
	const updatedLegalSettings = await legalSettings.save();
	await redis.set('legalSettings', JSON.stringify(updatedLegalSettings), 'EX', 60 * 60);
	res.status(200).json({
		success:true,
		message:"Team members updated successfully",
		legalSettings:updatedLegalSettings
	})
}
export const handleCheckHelpFullFaq = async(req,res)=>{
	const {
		faqId,
		helpful,
	} = req.body;
	const legalSettings = await LegalSettings.findOne({});
	if(!legalSettings){
		return res.status(404).json({
			success: false,
			message: "Faq not found",
		});
	}
	const faqToUpdate = legalSettings.faqs.find((faq) => faq._id.toString() === faqId);
	if(!faqToUpdate){
		return res.status(404).json({
			success: false,
			message: "Faq not found",
		});
	}
	if(helpful){
		faqToUpdate.helpfull += 1;
	}else{
		faqToUpdate.notHelpful += 1;
	}
	const updatedLegalSettings = await legalSettings.save();
	await redis.set('legalSettings', JSON.stringify(updatedLegalSettings), 'EX', 60 * 60); // Cache for 1 hour
	res.status(200).json({
		success: true,
		message: "Faq fetched successfully",
		legalSettings: updatedLegalSettings,
	});
}

export const getLegalSettings = async(req,res)=>{
	const cached = req.query.renderer === '1' ? null : await redis.get('legalSettings');
	if(cached){
		return res.status(200).json({success: true, legalSettings: JSON.parse(cached)});
	}
    const legalSettings = await LegalSettings.findOne({}).select("-_id -__v").lean();
    if(!legalSettings){
        return res.status(404).json({
            success: false,
        });
    }
    await redis.set('legalSettings', JSON.stringify(legalSettings), 'EX', 60 * 60); // Cache for 1 hour
    res.status(200).json({
        success: true,
        legalSettings,
    });
}