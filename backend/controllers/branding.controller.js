import { BrandingPreset } from '../models/brandingPreset.model.js';
import { generateId } from '../lib/other.utils.js';
import File from '../models/File.model.js';

const BRANDING_PROJECTION = {
    primaryColor: 1,
    backgroundStart: 1,
    backgroundEnd: 1,
    textColor: 1,
    logoUrl: 1,
    backgroundUrl: 1,
    fileId: 1,
    userId: 1,
    createdAt: 1
};

export const createBrandingPreset = async (req,res) => {
    const images = req.sizesWithImages;
    const {
        fileId,
        primaryColor, 
        backgroundStart, 
        backgroundEnd, 
        textColor,
        names,
    } = req.body;

    const id = generateId();
    let allImages = [];

    if (Array.isArray(images) && images.length > 0 && names !== undefined) {
        const imagesNames = Array.isArray(names) ? names : [names];
        allImages = imagesNames.map((name, index) => ({
            name,
            url: images[index]?.secure_url || ''
        }));
    }

    const logo = allImages.find(f => f.name === 'logo')?.url || '';
    const background = allImages.find(f => f.name === 'background')?.url || '';

    const newBranding = await BrandingPreset.create({
        _id: id,
        fileId,
        primaryColor, 
        backgroundStart,
        backgroundEnd,
        textColor,
        logoUrl: logo,
        backgroundUrl: background,
        userId: req.user?.id
    });

    await File.findOneAndUpdate({ fileId }, { brandingPreset: newBranding._id }, { upsert: false });

    return res.status(200).json({ success:true, message:"Branding preset created successfully", id });
};

export const fetchAllBranding = async (req,res) => {
    // Parse and clamp pagination
    const pageInt = Math.max(parseInt(req.query.page) || 1, 1);
    const limitInt = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 100);

    // Build filter efficiently
    const and = [];
    if (req.query.dateFrom) {
        and.push({ createdAt: { $gte: new Date(req.query.dateFrom) } });
    }
    if (req.query.dateTo) {
        and.push({ createdAt: { $lte: new Date(req.query.dateTo) } });
    }

    if (req.query.keyword && req.query.keyword.trim() !== '') {
        const kw = req.query.keyword.trim();
        // Use $or to avoid overwriting fields and leverage indexed fields if any
        and.push({
            $or: [
                { fileId: { $regex: kw, $options: 'i' } },
                { primaryColor: { $regex: kw, $options: 'i' } },
                { backgroundStart: { $regex: kw, $options: 'i' } },
                { backgroundEnd: { $regex: kw, $options: 'i' } },
                { textColor: { $regex: kw, $options: 'i' } },
            ]
        });
    }

    const filter = and.length ? { $and: and } : {};

    // Execute count and page query in parallel, use projection with lean
    const [brandingPresets, total] = await Promise.all([
        BrandingPreset.find(filter, BRANDING_PROJECTION)
            .skip((pageInt - 1) * limitInt)
            .limit(limitInt)
            .sort({ createdAt: -1 })
            .populate({ path: "userId", select: "name email", options: { lean: true } })
            .lean(),
        BrandingPreset.countDocuments(filter)
    ]);

    return res.status(200).json({
        success: true,
        message: 'Fetched all branding presets',
        presets: brandingPresets,
        meta: {
            total,
            page: pageInt,
            limit: limitInt,
            totalPages: Math.ceil(total / limitInt)
        }
    });
};
export const applyBrandingPresetToFile = async (req,res) => {
	const { fileId } = req.params;
	const { presetId } = req.body;
	if(!presetId) return res.status(400).json({ success:false, message:'presetId is required in body' });
	const preset = await BrandingPreset.findById(presetId);
	if(!preset) return res.status(404).json({ success:false, message:'Branding preset not found' });
	const file = await File.findOneAndUpdate({ fileId }, { brandingPreset: preset._id }, { new: true });
	if(!file) return res.status(404).json({ success:false, message:'File not found' });
	return res.status(200).json({ success:true, message:'Applied branding preset to file', fileId, presetId });
}
export const fetchAllFilesBrandingPresets = async (req,res) => {
	const userId = req.user?.id;
	const presets = await BrandingPreset.find({ userId: { $exists: true, $ne: null, $eq: userId } }, BRANDING_PROJECTION).lean();
	return res.status(200).json({ success:true, message:'Fetched all file branding presets', presets });
};
export const deleteBrandingPreset = async (req,res) => {
    const { id } = req.params;
    // Return minimal payload; avoid sending entire doc
    const preset = await BrandingPreset.findByIdAndDelete(id, { projection: { _id: 1 } });
    if (!preset) return res.status(404).json({ success:false, message:'Not found' });
    res.status(200).json({ success:true, message:'Deleted branding preset', id });
};

export const deleteAllBrandingPresets = async (req,res) => {
    const result = await BrandingPreset.deleteMany({});
    res.status(200).json({ success:true, message:'Deleted all branding presets', deletedCount: result?.deletedCount || 0 });
};

export const deleteBulkBrandingPresets = async (req,res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ success:false, message:'Invalid request' });
    }
    // Ensure ids are unique and valid string/ObjectId values
    const uniqIds = [...new Set(ids)].filter(Boolean);
    const result = await BrandingPreset.deleteMany({ _id: { $in: uniqIds } });
    res.status(200).json({ success:true, message:'Deleted branding presets', deletedCount: result?.deletedCount || 0, ids: uniqIds });
};

export const getBrandingPreset = async (req,res) => {
    const { id } = req.params;
    // Use projection to return only required fields
    const preset = await BrandingPreset.findById(id, BRANDING_PROJECTION).lean();
    if (!preset) return res.status(404).json({ success:false, message:'Not found' });

    res.status(200).json({
        success:true,
        message:'Loaded branding preset',
        preset: {
            primaryColor: preset.primaryColor,
            backgroundStart: preset.backgroundStart,
            backgroundEnd: preset.backgroundEnd,
            textColor: preset.textColor,
            logoUrl: preset.logoUrl,
            backgroundUrl: preset.backgroundUrl
        }
    });
};
