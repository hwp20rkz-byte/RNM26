package com.rnm26.openjarvis;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.widget.Button;
import android.widget.EditText;
import android.widget.TextView;

/** First-run and "Сервер" shortcut screen: where the OpenJarvis server lives and its API key. */
public class SetupActivity extends Activity {

    private EditText inputUrl;
    private EditText inputKey;
    private TextView status;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_setup);
        EdgeToEdge.pad(findViewById(R.id.root));

        inputUrl = findViewById(R.id.input_url);
        inputKey = findViewById(R.id.input_key);
        status = findViewById(R.id.status);
        Button check = findViewById(R.id.btn_check);
        Button save = findViewById(R.id.btn_save);

        inputUrl.setText(Prefs.url(this));
        inputKey.setText(Prefs.apiKey(this));

        check.setOnClickListener(v -> check());
        save.setOnClickListener(v -> save());
    }

    private void check() {
        String url = Prefs.normalizeUrl(inputUrl.getText().toString());
        if (url.isEmpty()) {
            inputUrl.setError(getString(R.string.err_empty_url));
            return;
        }
        inputUrl.setText(url);
        status.setText(R.string.status_checking);
        ServerCheck.run(url, inputKey.getText().toString().trim(), (result, code, detail) -> {
            if (isFinishing()) return;
            if (result == ServerCheck.OK) {
                status.setText(R.string.status_ok);
            } else if (result == ServerCheck.AUTH_FAILED) {
                status.setText(getString(R.string.status_auth_fail, code));
            } else {
                status.setText(getString(R.string.status_fail, detail));
            }
        });
    }

    private void save() {
        String url = Prefs.normalizeUrl(inputUrl.getText().toString());
        if (url.isEmpty()) {
            inputUrl.setError(getString(R.string.err_empty_url));
            return;
        }
        Prefs.save(this, url, inputKey.getText().toString().trim());
        Intent open = new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        startActivity(open);
        finish();
    }
}
