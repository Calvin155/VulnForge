<!doctype html><title>Parcel proof of delivery</title>
<h1>Upload proof of delivery</h1>
<form method="post" enctype="multipart/form-data"><input type="file" name="photo"><button>Upload</button></form>
<?php
if (isset($_FILES['photo']) && $_FILES['photo']['error'] === UPLOAD_ERR_OK) {
    $name = basename($_FILES['photo']['name']);
    $ext = strtolower(pathinfo($name, PATHINFO_EXTENSION));
    // VULNERABLE: trusts the client's Content-Type and blocks a single extension.
    if (strpos($_FILES['photo']['type'], 'image/') !== 0) {
        echo '<p>Only images are allowed.</p>';
    } elseif ($ext === 'php' || $name[0] === '.') {
        echo '<p>That file type is blocked.</p>';
    } elseif (move_uploaded_file($_FILES['photo']['tmp_name'], __DIR__ . '/uploads/' . $name)) {
        echo '<p>Saved to <a href="/uploads/' . rawurlencode($name) . '">/uploads/' . htmlspecialchars($name) . '</a></p>';
    }
}
