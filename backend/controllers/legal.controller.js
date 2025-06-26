import LegalSettings from "../models/legal.modal.js";



export const updateLegalSettings = async (req, res) => {
    const{
        contactUsInfo,
        faqs,
        termsConditions,
        privacyPolicy,
    } = req.body;
    console.log("Legal settings Update",req.body);
    let legalSettings = await LegalSettings.findOne();
    if(!legalSettings){
        legalSettings = new LegalSettings({
            contactUsInfo,
            faqs,
            termsConditions,
            privacyPolicy,
        });
        await legalSettings.save();
        return res.status(201).json({
            success: true,
            message: "Legal settings created successfully",
            legalSettings,
        });
    }
    if(contactUsInfo !== undefined) legalSettings.contactUsInfo = contactUsInfo;
    if(faqs !== undefined) legalSettings.faqs = faqs;
    if(termsConditions !== undefined) legalSettings.termsConditions = termsConditions;
    if(privacyPolicy !== undefined) legalSettings.privacyPolicy = privacyPolicy;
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