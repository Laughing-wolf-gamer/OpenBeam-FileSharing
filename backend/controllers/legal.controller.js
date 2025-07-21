import LegalSettings from "../models/legal.modal.js";



export const updateLegalSettings = async (req, res) => {
    const{
        privacyPolicyMeta,
		privacyPolicySections,
		termsMeta,
		termsSections,
		faqsMeta,
        faqs,
		aboutMeta,
		aboutSections,
		contactMeta,
		contactInfo,
		teamMembers,
		contactFormMeta,
		contactFormFields
    } = req.body;
    console.log("Legal settings Update",req.body);
    let legalSettings = await LegalSettings.findOne();
    if(!legalSettings){
        legalSettings = new LegalSettings({
            privacyPolicyMeta,
			privacyPolicySections,
			termsMeta,
			termsSections,
			faqsMeta,
			faqs,
			aboutMeta,
			aboutSections,
			contactMeta,
			contactInfo,
			teamMembers,
			contactFormMeta,
			contactFormFields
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
    if(aboutMeta !== undefined) legalSettings.aboutMeta = aboutMeta;
    if(aboutSections !== undefined) legalSettings.aboutSections = aboutSections;
    if(contactMeta !== undefined) legalSettings.contactMeta = contactMeta;
    if(contactInfo !== undefined) legalSettings.contactInfo = contactInfo;
    if(teamMembers !== undefined) legalSettings.teamMembers = teamMembers;
    if(contactFormMeta !== undefined) legalSettings.contactFormMeta = contactFormMeta;
    if(contactFormFields !== undefined) legalSettings.contactFormFields = contactFormFields;

    await legalSettings.save();

    res.status(200).json({
        success: true,
        message: "Legal settings updated successfully",
        legalSettings,
    });
}

export const getLegalSettings = async(req,res)=>{
    const legalSettings = await LegalSettings.findOne();
    if(!legalSettings){
        return res.status(404).json({
            success: false,
            message: "Legal Settings not found",
        });
    }
    res.status(200).json({
        success: true,
        message: "Legal Fetched updated successfully",
        legalSettings,
    });
}