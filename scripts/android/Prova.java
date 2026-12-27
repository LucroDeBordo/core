// MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
package pro.jcem.paridade;

import android.app.Activity;
import android.app.Instrumentation;
import android.os.Bundle;

/** A execução ocorre no processo do APK de teste. Cada APK contém uma única ABI. */
public final class Prova extends Instrumentation {
    private static native int executar(String pasta);

    @Override public void onCreate(Bundle argumentos) {
        super.onCreate(argumentos);
        start();
    }

    @Override public void onStart() {
        System.loadLibrary("prova");
        int erro = executar(getTargetContext().getApplicationInfo().dataDir);
        Bundle resultado = new Bundle();
        resultado.putInt("codigo", erro);
        finish(erro == 0 ? Activity.RESULT_OK : Activity.RESULT_CANCELED, resultado);
    }
}
