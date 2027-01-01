package com.robucraft.game;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Hands the one photo being shared to the app the player picked, read-only. */
public class Photos extends ContentProvider {
  File file() { return new File(new File(getContext().getCacheDir(), "photos"), "robucraft.jpg"); }
  @Override public boolean onCreate() { return true; }
  @Override public String getType(Uri u) { return "image/jpeg"; }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException { return ParcelFileDescriptor.open(file(), ParcelFileDescriptor.MODE_READ_ONLY); }
  @Override public Cursor query(Uri u, String[] p, String s, String[] a, String o) { MatrixCursor c = new MatrixCursor(new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }); c.addRow(new Object[] { "robucraft.jpg", file().length() }); return c; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String s, String[] a) { return 0; }
  @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
