# Choix du compilateur pour les essais sur PC.
#
# g++ s'il est installé (c'est le cas sur GitHub). Sinon, celui du paquet Python
# « ziglang » : pip install ziglang. Rien à régler, rien à installer d'autre.
import shutil

Import("env", "projenv")

if not shutil.which("g++"):
    python = '"%s"' % env.subst("$PYTHONEXE")
    zig = python + " -m ziglang "
    for e in (env, projenv):
        e.Replace(CC=zig + "cc", CXX=zig + "c++", LINK=zig + "c++", AR=zig + "ar", RANLIB=zig + "ranlib")
