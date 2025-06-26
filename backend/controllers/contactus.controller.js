import ContactManagementModel from "../models/contactManagement.model.js";
import ContactSubmission from "../models/ContactSubmission.model.js";


export const updateContactUsForm = async(req,res)=>{
    const{
        formFields
    } = req.body;
    console.log("contact Form Fields",formFields);
    let contactManagement = await ContactManagementModel.findOne({});
    if(!contactManagement){
        contactManagement = await ContactManagementModel.create({
            formFields,
            submissions:[],
        })
        return res.status(200).json({success:true,message:"Successful Create Contact Management",formFields:contactManagement.formFields});
    }
    if(formFields !== undefined) contactManagement.formFields = formFields;
    await contactManagement.save();
    res.status(200).json({
        success:true,
        message:"Successfully Updated Form",
        formFields:contactManagement.formFields
    });
}

export const updateSubmission = async(req,res)=>{
    const submissionId = req.params.id;
    console.log("Contact Submission Updated: ",req.body,submissionId);
    const{
        status,
        data,
        priority,
        notes,
        assignedTo
    } = req.body;
    const submission = await ContactSubmission.findById(submissionId);
    if(!submission){
        return res.status(404).json({success:false,message:'No contact form Created'});
    }
    if(data !== undefined) submission.data = data;
    if(status !== undefined) submission.status = status;
    if(priority !== undefined) submission.priority = priority;
    if(notes !== undefined) submission.notes = notes;
    if(assignedTo !== undefined) submission.assignedTo = assignedTo;
    await submission.save();
    const contactSubmission = await ContactManagementModel.findOne({}).populate('submissions')
    res.status(200).json({success:true,message:'Successfully Update Submission',submissions:contactSubmission.submissions});

}

export const submitContactUsByUser = async(req,res)=>{
    const newSubmission = await ContactSubmission.create({
        data:req.body,
    })
    const updated = await ContactManagementModel.findOneAndUpdate(
        {},
        { $push: { submissions: newSubmission._id } },
        { new: true } // optional: returns the updated document
    )
    res.status(200).json({
        success:true,
        message:"Successfully Set New Submission",
    });
}

export const fetchContactForm = async(req,res)=>{
    const contactManagement = await ContactManagementModel.findOne();
    if(!contactManagement){
        return res.status(404).json({success:false,message:'No contact form Created'});
    }
    res.status(200).json({success:true,messaging:"Successful Fetch Contact form",formFields:contactManagement.formFields});
}
export const fetchContactFormSubmission = async(req,res)=>{
    const contactManagement = await ContactManagementModel.findOne().populate('submissions');
    if(!contactManagement){
        return res.status(404).json({success:false,message:'No contact form Created'});
    }
    // console.log("Contact Management: ",contactManagement.submissions);
    res.status(200).json({success:true,messaging:"Successful Fetch Contact Submissions",submissions:contactManagement.submissions});
}