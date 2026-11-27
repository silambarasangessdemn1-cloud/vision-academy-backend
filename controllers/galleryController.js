import {isDbConnected} from '../config/db.js';
import {Gallery} from '../models/Gallery.js';
import {deleteFromCloudinary, uploadToCloudinary} from '../services/cloudinaryService.js';
import {memoryStore} from '../utils/memoryStore.js';

// @desc    Get all gallery images
// @route   GET /api/gallery
// @access  Public
export async function getGallery(req, res) {
  try {
    const {category} = req.query;
    const isAdmin = Boolean(req.query.all === 'true');

    if (isDbConnected()) {
      const query = {};
      if (!isAdmin) query.isPublished = true;
      if (category && category !== 'All') query.category = category;

      const items = await Gallery.find(query).sort({createdAt: -1});
      return res.json({success: true, count: items.length, data: items});
    }

    let data = isAdmin
      ? memoryStore.gallery
      : memoryStore.gallery.filter((g) => g.isPublished);

    if (category && category !== 'All') {
      data = data.filter((g) => g.category === category);
    }

    return res.json({success: true, count: data.length, data});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Create / Upload gallery image(s)
// @route   POST /api/admin/gallery
// @access  Private (Admin)
export async function createGalleryItem(req, res) {
  const uploadedCloudinaryList = [];
  try {
    const {title, category, caption, aspectClass, isPublished} = req.body;

    const files = req.files || (req.file ? [req.file] : []);

    if (files.length === 0 && !req.body.imageUrl) {
      return res.status(400).json({
        success: false,
        message: 'Please upload at least one image or provide an image URL.',
      });
    }

    const createdItems = [];

    if (files.length > 0) {
      for (const [idx, file] of files.entries()) {
        const uploaded = await uploadToCloudinary(file.buffer, 'website/gallery', file.mimetype);
        uploadedCloudinaryList.push(uploaded);

        const itemTitle = files.length > 1 ? `${title || 'Gallery Image'} (${idx + 1})` : (title || 'Vision Academy Campus');

        const itemData = {
          title: itemTitle,
          category: category || 'Classrooms',
          caption: caption || '',
          imageUrl: uploaded.imageUrl,
          cloudinaryPublicId: uploaded.cloudinaryPublicId,
          aspectClass: aspectClass || 'aspect-[4/3]',
          isPublished: isPublished !== false && isPublished !== 'false',
        };

        if (isDbConnected()) {
          const created = await Gallery.create(itemData);
          createdItems.push(created);
        } else {
          const newItem = {
            _id: `g_${Date.now()}_${idx}`,
            ...itemData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          memoryStore.gallery.unshift(newItem);
          createdItems.push(newItem);
        }
      }
    } else {
      // Single URL-based entry
      const itemData = {
        title: title || 'Vision Academy Activity',
        category: category || 'Classrooms',
        caption: caption || '',
        imageUrl: req.body.imageUrl,
        cloudinaryPublicId: null,
        aspectClass: aspectClass || 'aspect-[4/3]',
        isPublished: isPublished !== false && isPublished !== 'false',
      };

      if (isDbConnected()) {
        const created = await Gallery.create(itemData);
        createdItems.push(created);
      } else {
        const newItem = {
          _id: `g_${Date.now()}`,
          ...itemData,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        memoryStore.gallery.unshift(newItem);
        createdItems.push(newItem);
      }
    }

    return res.status(201).json({
      success: true,
      message: `${createdItems.length} gallery image(s) uploaded successfully!`,
      data: createdItems.length === 1 ? createdItems[0] : createdItems,
    });
  } catch (error) {
    for (const item of uploadedCloudinaryList) {
      if (item.cloudinaryPublicId) {
        await deleteFromCloudinary(item.cloudinaryPublicId);
      }
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Update gallery image
// @route   PUT /api/admin/gallery/:id
// @access  Private (Admin)
export async function updateGalleryItem(req, res) {
  let uploadedCloudinary = null;
  let oldPublicId = null;

  try {
    const {id} = req.params;

    let existing = null;
    if (isDbConnected()) {
      existing = await Gallery.findById(id);
    } else {
      existing = memoryStore.gallery.find((g) => g._id === id);
    }

    if (!existing) {
      return res.status(404).json({success: false, message: 'Gallery item not found.'});
    }

    oldPublicId = existing.cloudinaryPublicId;
    let imageUrl = req.body.imageUrl || existing.imageUrl;
    let cloudinaryPublicId = existing.cloudinaryPublicId;

    if (req.file) {
      uploadedCloudinary = await uploadToCloudinary(
        req.file.buffer,
        'website/gallery',
        req.file.mimetype
      );
      imageUrl = uploadedCloudinary.imageUrl;
      cloudinaryPublicId = uploadedCloudinary.cloudinaryPublicId;
    }

    const updates = {...req.body};
    if (updates.isPublished !== undefined) updates.isPublished = updates.isPublished === true || updates.isPublished === 'true';
    updates.imageUrl = imageUrl;
    updates.cloudinaryPublicId = cloudinaryPublicId;

    if (isDbConnected()) {
      const updated = await Gallery.findByIdAndUpdate(id, updates, {new: true, runValidators: true});

      if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
        await deleteFromCloudinary(oldPublicId);
      }

      return res.json({
        success: true,
        message: 'Gallery item updated successfully!',
        data: updated,
      });
    }

    const idx = memoryStore.gallery.findIndex((g) => g._id === id);
    memoryStore.gallery[idx] = {
      ...memoryStore.gallery[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (uploadedCloudinary && oldPublicId && oldPublicId !== cloudinaryPublicId) {
      await deleteFromCloudinary(oldPublicId);
    }

    return res.json({
      success: true,
      message: 'Gallery item updated successfully!',
      data: memoryStore.gallery[idx],
    });
  } catch (error) {
    if (uploadedCloudinary?.cloudinaryPublicId) {
      await deleteFromCloudinary(uploadedCloudinary.cloudinaryPublicId);
    }
    return res.status(500).json({success: false, message: error.message});
  }
}

// @desc    Delete gallery image & remove from Cloudinary
// @route   DELETE /api/admin/gallery/:id
// @access  Private (Admin)
export async function deleteGalleryItem(req, res) {
  try {
    const {id} = req.params;

    if (isDbConnected()) {
      const item = await Gallery.findById(id);
      if (!item) {
        return res.status(404).json({success: false, message: 'Gallery item not found.'});
      }

      if (item.cloudinaryPublicId) {
        await deleteFromCloudinary(item.cloudinaryPublicId);
      }

      await Gallery.findByIdAndDelete(id);
      return res.json({success: true, message: 'Gallery image removed successfully.'});
    }

    const idx = memoryStore.gallery.findIndex((g) => g._id === id);
    if (idx === -1) {
      return res.status(404).json({success: false, message: 'Gallery item not found.'});
    }

    const item = memoryStore.gallery[idx];
    if (item.cloudinaryPublicId) {
      await deleteFromCloudinary(item.cloudinaryPublicId);
    }

    memoryStore.gallery.splice(idx, 1);
    return res.json({success: true, message: 'Gallery image removed successfully.'});
  } catch (error) {
    return res.status(500).json({success: false, message: error.message});
  }
}
