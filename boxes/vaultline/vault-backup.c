#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int main(void) {
    if (setgid(0) || setuid(0)) return 1;
    puts("Backing up /opt/vault ...");
    /* VULNERABLE: "tar" is looked up through the caller's PATH while running as root. */
    return system("tar czf /var/backups/vault.tgz -C /opt vault");
}
